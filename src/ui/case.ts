// Pop-up projektu (case study) na cały ekran.
//
// Otwieranie: obrazek kafla („skórka”, #skin) rośnie od miejsca kafla w siatce do dużego obrazka
// na górze pop-upu, a potem wjeżdża reszta treści. Zamykanie: to samo w drugą stronę.
// Układ: na górze duży obrazek, pod nim tytuł i fakty, potem sekcje: tekst po lewej, grafiki po prawej.

import type { CaseImage, Project, Section } from '../data/types'
import type { Rect } from '../grid/grid'
import { tileColor } from '../grid/atlas'
import { esc } from '../lib/dom'
import { reducedMotion as red } from '../lib/motion'
import { token } from '../lib/tokens'
import { compareHtml, createCompares } from './compare'
import { createLightbox } from './lightbox'
import { createPosters, posterHtml } from './poster'

export interface CaseView {
  readonly isOpen: boolean
  /** Który projekt jest otwarty (-1 = żaden). */
  readonly index: number
  /** Otwiera projekt i. `from` = gdzie na ekranie jest jego kafel (null = bez przejścia z kafla). */
  open(i: number, from: Rect | null): Promise<void>
  /** Podmienia treść na inny projekt (poprzedni / następny); pop-up zostaje otwarty. */
  swap(i: number): void
  /** Zamyka. `to()` mówi, gdzie jest teraz kafel, do którego pop-up się kurczy (null = samo zniknięcie). */
  close(to: (() => Rect | null) | null): Promise<void>
}

interface Actions {
  prev(): void
  next(): void
  close(): void
}

const MORPH = { duration: 720, easing: 'cubic-bezier(.65, 0, .35, 1)' } // jak --ease-in-out
const pad = (v: number) => String(v).padStart(2, '0')
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** „Nazwa — opis” → pogrubiona nazwa i opis; bez myślnika zwykły tekst. */
function point(t: string) {
  const at = t.indexOf(' — ')
  return at < 0 ? `<li>${esc(t)}</li>` : `<li><b>${esc(t.slice(0, at))}</b> ${esc(t.slice(at + 3))}</li>`
}
/** Obrazek w przycisku: klik powiększa go na cały ekran (src/ui/lightbox.ts). */
const zoom = (src: string, alt: string, lazy = true) =>
  `<button class="zoom" aria-label="Enlarge: ${esc(alt)}"><img src="${esc(src)}" alt="${esc(alt)}"${lazy ? ' loading="lazy"' : ''} decoding="async"></button>`
const paras = (a?: string[]) => (a ?? []).map((t) => `<p>${esc(t)}</p>`).join('')

export function createCase(el: HTMLElement, skin: HTMLElement, projects: Project[], act: Actions): CaseView {
  const n = projects.length
  let wanted = -1 // projekt, o który ktoś poprosił (-1 = zamknięte)
  let shown = -1 // projekt, który pop-up naprawdę teraz pokazuje
  let busy: Promise<void> = Promise.resolve()
  let lastFocus: HTMLElement | null = null
  el.tabIndex = -1 // pop-up sam może dostać fokus (bez obwódki, patrz #case:focus w app.css)
  const posters = createPosters(el)
  const compares = createCompares(el)
  const lightbox = createLightbox(el)

  el.addEventListener('click', (e) => {
    const t = e.target as HTMLElement
    if (t.closest('[data-close]')) act.close()
    const go = t.closest<HTMLElement>('[data-go]')?.dataset.go
    if (go === 'prev') act.prev()
    if (go === 'next') act.next()
  })

  // ===== Treść =====
  function render(i: number): string {
    const p = projects[i]!
    const used = new Set<string>()

    // obrazek z folderu projektu; brakujący plik podczas pracy (npm run dev) to ramka z nazwą, na stronie nic
    const img = (im: CaseImage) => {
      const src = p.files[im.file]
      const cap = im.caption ? `<figcaption>${esc(im.caption)}</figcaption>` : ''
      if (src) {
        used.add(src)
        const alt = im.caption ? `${p.title}: ${im.caption}` : p.title
        return `<figure>${zoom(src, alt)}${cap}</figure>`
      }
      return import.meta.env.DEV ? `<figure class="miss"><div>${esc(im.file)}</div>${cap}</figure>` : ''
    }

    // duży obrazek na górze: hero z project.ts, a bez niego okładka kafla; bez obu kolor kafla
    const heroSrc = (p.hero && p.files[p.hero.file]) || p.cover
    if (heroSrc) used.add(heroSrc)
    const heroLabel = !heroSrc && import.meta.env.DEV ? `<span class="fn">${esc(p.hero?.file ?? 'cover.jpg')}</span>` : ''
    const hero = `<figure class="chero" style="--c:${tileColor()}">${
      heroSrc ? zoom(heroSrc, p.hero?.caption ?? p.title, false) : heroLabel
    }</figure>`

    const tags = p.tags?.length ? `<ul class="tags">${p.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''
    const facts = p.facts?.length
      ? `<dl class="facts">${p.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`
      : ''

    // kafelek galerii bento: size = wide / tall / big, fit 'contain' = bez przycinania
    const tile = (im: CaseImage) => {
      const src = p.files[im.file]
      const cls = [im.size, im.fit === 'contain' ? 'contain' : '', im.focus === 'top' ? 'at-top' : ''].filter(Boolean).join(' ')
      const cap = im.caption ? `<figcaption>${esc(im.caption)}</figcaption>` : ''
      if (src) {
        used.add(src)
        const alt = im.caption ? `${p.title}: ${im.caption}` : p.title
        return `<figure class="${cls}">${zoom(src, alt)}${cap}</figure>`
      }
      return import.meta.env.DEV ? `<figure class="miss ${cls}"><div>${esc(im.file)}</div>${cap}</figure>` : ''
    }

    // Sekcje. Zwykła: tekst po lewej (przyklejony przy przewijaniu), grafiki po prawej.
    // Bez grafik: lista jako kafelki w jednym rzędzie na całą szerokość, a sam tekst: nagłówek po lewej, akapity po prawej.
    // Bento: tekst u góry, pod nim mozaika na całą szerokość. Z plakatem: plakat rozkłada się na warstwy (src/ui/poster.ts).
    const section = (s: Section, num: number) => {
      const list = s.list?.length ? s.list.map(point).join('') : ''
      const title = `<h3><span>${pad(num)}</span> ${esc(s.title)}</h3>${s.lead ? `<p class="lead">${esc(s.lead)}</p>` : ''}`
      const head = title + paras(s.text)
      if (s.poster) {
        const xp = posterHtml(s.poster, p.files, head, (list ? `<ul class="pts">${list}</ul>` : '') + paras(s.outro), p.title)
        xp.used.forEach((u) => used.add(u))
        return `<section class="sec xp-sec">${xp.html}</section>`
      }
      if (s.compare) {
        // suwak „przed i po” na całą szerokość (src/ui/compare.ts), tekst nad nim
        const cmp = compareHtml(s.compare, p.files, p.title)
        cmp.used.forEach((u) => used.add(u))
        const text = `${head}${list ? `<ul class="pts">${list}</ul>` : ''}${paras(s.outro)}`
        return `<section class="sec cmp-sec"><div class="st">${text}</div>${cmp.html}</section>`
      }
      if (s.layout === 'bento') {
        const tiles = (s.images ?? []).map(tile).join('')
        const text = `${head}${list ? `<ul class="pts">${list}</ul>` : ''}${paras(s.outro)}`
        return `<section class="sec bento-sec"><div class="st">${text}</div><div class="bento">${tiles}</div></section>`
      }
      if (s.numbers?.length) {
        const nums = s.numbers.map(([v, t]) => `<li><b>${esc(v)}</b> ${esc(t)}</li>`).join('')
        return `<section class="sec cards-sec"><div class="st">${head}${paras(s.outro)}</div><ul class="cards nums">${nums}</ul></section>`
      }
      if (s.people?.length) {
        // sam duży tytuł, bez numeru i małej etykiety
        const people = s.people.map(([n, role]) => `<li><span>${esc(n)}</span><span>${esc(role)}</span></li>`).join('')
        return `<section class="sec text-sec"><div class="st"><h3 class="big-t">${esc(s.title)}</h3>${paras(s.text)}${paras(s.outro)}</div><ul class="sm people">${people}</ul></section>`
      }
      const imgs = (s.images ?? []).map(img).join('')
      if (!imgs && list) {
        return `<section class="sec cards-sec"><div class="st">${head}${paras(s.outro)}</div><ul class="cards">${list}</ul></section>`
      }
      if (!imgs) {
        return `<section class="sec text-sec"><div class="st">${title}</div><div class="sm">${paras(s.text)}${paras(s.outro)}</div></section>`
      }
      const left = `${head}${list ? `<ul class="pts">${list}</ul>` : ''}${paras(s.outro)}`
      return `<section class="sec"><div class="st">${left}</div><div class="sm">${imgs}</div></section>`
    }

    // na stronie (nie w dev) pomijamy sekcje, z których nic by nie zostało, np. „On site” bez wgranych zdjęć
    const filled = (s: Section) =>
      import.meta.env.DEV ||
      !!(s.text?.length || s.list?.length || s.numbers?.length || s.people?.length || s.outro?.length || s.poster) ||
      !!s.images?.some((im) => p.files[im.file]) ||
      !!(s.compare && p.files[s.compare.before.file] && p.files[s.compare.after.file])
    let secs: Section[] = (p.sections ?? []).filter(filled)
    if (!secs.length) {
      // prosty projekt (samo body): jedna sekcja z tekstem i wszystkimi obrazkami
      secs = [{ title: 'Overview', text: p.body?.length ? p.body : ['Case study coming soon.'] }]
    }
    let num = 0 // sekcje z ludźmi (Credits) nie mają numeru, więc ich nie liczymy
    let body = secs.map((s) => section(s, s.people?.length ? num : ++num)).join('')
    // obrazki z folderu nieużyte nigdzie wyżej: na końcu
    const rest = p.gallery.filter((src) => !used.has(src))
    if (rest.length) {
      const figs = rest.map((src, k) => `<figure>${zoom(src, `${p.title}, image ${k + 1}`)}</figure>`)
      body += `<section class="sec"><div class="st"><h3><span>${pad(num + 1)}</span> More</h3></div><div class="sm">${figs.join('')}</div></section>`
    }

    const meta = [p.category, p.client, String(p.year)].filter(Boolean).join(' · ')
    const nav =
      n > 1
        ? `<button data-go="prev" aria-label="Previous project">←</button><button data-go="next" aria-label="Next project">→</button>`
        : ''
    const next = projects[(i + 1) % n]!
    const end =
      n > 1
        ? `<button data-go="next"><small>Next project</small><span>${esc(next.title)} →</span></button>`
        : `<button data-close><small>That’s all for now</small><span>Back to work ↩</span></button>`

    return (
      `<div class="cbar"><p class="meta"><b>${pad(i + 1)}/${pad(n)}</b>${esc(meta)}</p>` +
      `<div class="cnav">${nav}<button class="x" data-close aria-label="Close project">×</button></div></div>` +
      hero +
      `<div class="chead"><div><h2 id="case-title">${esc(p.title)}</h2>${tags}</div><div><p class="sum">${esc(p.summary)}</p>${facts}</div></div>` +
      `<div class="cbody">${body}</div>` +
      `<div class="cend">${end}</div>`
    )
  }

  // ===== Pomocnicze =====
  /** Reszta strony nie reaguje na klawiaturę i czytniki ekranu, kiedy pop-up jest otwarty. */
  function setInert(on: boolean) {
    for (const c of Array.from(document.body.children)) {
      if (c === el || c === skin || c.id === 'cursor' || c.tagName === 'SCRIPT') continue
      ;(c as HTMLElement).inert = on
    }
  }

  function placeSkin(r: Rect) {
    Object.assign(skin.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` })
  }
  const frame = (r: Rect) => ({ left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` })

  /** Skórka wygląda jak kafel: okładka albo kolor kafla. */
  function dressSkin(i: number) {
    const p = projects[i]!
    skin.style.backgroundColor = tileColor()
    skin.style.backgroundImage = p.cover ? `url("${p.cover}")` : 'none'
  }

  const heroRect = (): Rect => {
    const r = el.querySelector('.chero')!.getBoundingClientRect()
    return { x: r.left, y: r.top, w: r.width, h: r.height }
  }

  /** Czeka, aż duży obrazek się wczyta (najwyżej 1,5 s), żeby po zniknięciu skórki nie mignęła pustka. */
  function heroLoaded(): Promise<void> {
    const im = el.querySelector<HTMLImageElement>('.chero img')
    if (!im || im.complete) return Promise.resolve()
    return Promise.race([im.decode().catch(() => undefined), wait(1500)]).then(() => undefined)
  }

  /** Baner ma tyle miejsca, żeby pod nim na pierwszym ekranie zmieścił się cały nagłówek (nazwa, opis, fakty).
   *  Mierzymy nagłówek bez dolnego odstępu i podajemy CSS-owi jako --head (używa go .chero w app.css). */
  function fitHero() {
    const head = el.querySelector<HTMLElement>('.chead')
    if (!head) return
    const bottom = parseFloat(getComputedStyle(head).paddingBottom) || 0
    el.style.setProperty('--head', `${Math.ceil(head.offsetHeight - bottom)}px`)
  }
  addEventListener('resize', () => {
    if (shown >= 0) fitHero()
  })

  function show(i: number) {
    lightbox.close()
    shown = i
    el.innerHTML = render(i)
    el.hidden = false
    el.scrollTop = 0
    // wysokość paska u góry: pod nim przyklejają się tekst sekcji i plakat
    el.style.setProperty('--bar', `${el.querySelector<HTMLElement>('.cbar')?.offsetHeight ?? 68}px`)
    fitHero()
    posters.init()
    compares.init()
  }

  /** Kroki (otwórz, podmień, zamknij) idą po kolei, nawet gdy ktoś klika szybciej niż trwa animacja. */
  function queue(step: () => Promise<void>) {
    busy = busy.then(step).catch((err) => console.error(err))
    return busy
  }
  // przerwana animacja odrzuca .finished; dla nas to po prostu jej koniec
  const done = (a: Animation) => a.finished.then(() => undefined, () => undefined)

  // ===== API =====
  // `wanted` zmienia się od razu po kliknięciu, `shown` dopiero gdy pop-up naprawdę coś pokazuje
  const view: CaseView = {
    get isOpen() {
      return wanted >= 0
    },
    get index() {
      return wanted
    },

    open(i, from) {
      wanted = i
      return queue(async () => {
        if (wanted !== i) return // zamknięty, zanim zdążył się otworzyć
        lastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
        el.classList.add('morph') // treść schowana, dopóki skórka nie dojedzie
        show(i)
        setInert(true)
        document.body.classList.add('case-open')
        el.focus({ preventScroll: true }) // fokus na pop-upie; Tab przechodzi dalej po jego przyciskach

        if (!red && from) {
          dressSkin(i)
          placeSkin(from)
          skin.hidden = false
          const to = heroRect()
          el.animate([{ backgroundColor: 'transparent' }, { backgroundColor: token('--bg') }], { duration: MORPH.duration * 0.8, easing: 'ease-out' })
          await done(skin.animate([frame(from), frame(to)], { ...MORPH, fill: 'forwards' }))
          placeSkin(to)
          el.classList.remove('morph') // duży obrazek pojawia się pod skórką, reszta treści wjeżdża
          await heroLoaded()
          await done(skin.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220 }))
          skin.getAnimations().forEach((a) => a.cancel())
          skin.hidden = true
        } else {
          await new Promise(requestAnimationFrame)
          el.classList.remove('morph')
        }
      })
    },

    swap(i) {
      if (wanted < 0 || i === wanted) return
      wanted = i
      void queue(async () => {
        if (wanted !== i || shown < 0) return
        const focused = (document.activeElement as HTMLElement | null)?.dataset?.go
        el.classList.add('swap')
        await wait(red ? 0 : 160)
        show(i)
        const again = focused ? el.querySelector<HTMLElement>(`.cnav [data-go="${focused}"]`) : null
        ;(again ?? el).focus({ preventScroll: true })
        await new Promise(requestAnimationFrame)
        el.classList.remove('swap')
      })
    },

    close(to) {
      if (wanted < 0) return busy
      wanted = -1
      lightbox.close()
      return queue(async () => {
        if (shown < 0) return
        const target = !red && to ? to() : null
        if (target) {
          // skórka startuje z dużego obrazka (albo z całego ekranu, gdy jest już przewinięty poza kadr)
          const h = heroRect()
          const start: Rect = h.y + h.h > 80 ? h : { x: 0, y: 0, w: innerWidth, h: innerHeight }
          dressSkin(shown)
          placeSkin(start)
          skin.hidden = false
          el.classList.add('morph')
          el.animate([{ backgroundColor: token('--bg') }, { backgroundColor: 'transparent' }], { duration: MORPH.duration * 0.7, easing: 'ease-in', fill: 'forwards' })
          await done(skin.animate([frame(start), frame(target)], { ...MORPH, fill: 'forwards' }))
          placeSkin(target)
          await done(skin.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' }))
        }
        el.getAnimations().forEach((a) => a.cancel())
        skin.getAnimations().forEach((a) => a.cancel())
        skin.hidden = true
        el.hidden = true
        el.classList.remove('morph', 'swap')
        el.innerHTML = ''
        shown = -1
        setInert(false)
        document.body.classList.remove('case-open')
        if (lastFocus?.isConnected) lastFocus.focus({ preventScroll: true })
        lastFocus = null
      })
    },
  }
  return view
}
