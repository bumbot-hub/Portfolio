// Dyrygent: składa moduły w stronę i pilnuje trybów. Strona ma trzy warstwy jedna na drugiej:
//   hero (główne zdanie z soczewką) → Work (siatka albo lista na cały ekran) → reszta (About, Contact, stopka).
// Z WebGL (klasa .one na <html>) wszystkie trzy dzielą jeden ekran z soczewką: siatka jest zawsze w tle, a przejście
// to przejazd kamery (grid.travel), z którym jedzie treść hero i About. Bez WebGL działa opisany niżej slider.
// Między warstwami przechodzi się przesunięciem jak w sliderze: hero odjeżdża w górę, a Work wjeżdża
// od dołu i kamera dojeżdża na środek siatki (projekt 01). Work i reszta przesuwają się tak samo. W Work kółko przesuwa projekty, a przepchnięcie kamery za górny
// brzeg wraca do hero, za dolny prowadzi do About. Z góry About kółkiem w górę wraca się do Work.
// Tu jest też pop-up projektu z własnym adresem (…/hotb26/), pasek u góry i klawiatura.

import { projects } from './data/projects'
import { buildAtlas, buildRows } from './grid/atlas'
import { createGrid, type Grid, type Rect, type View } from './grid/grid'
import { createLayer, type Layer } from './hero/layer'
import { createNameLens, type NameLens } from './hero/name-lens'
import { createAddress } from './lib/address'
import { $ } from './lib/dom'
import { reducedMotion as red } from './lib/motion'
import { scramble } from './lib/scramble'
import { fonts } from './lib/tokens'
import { createCase } from './ui/case'
import { createCursor } from './ui/cursor'
import { createList } from './ui/list'
import { createTag } from './ui/readout'
import { createRuler } from './ui/ruler'
import { createTheme } from './ui/theme'

type Mode = 'hero' | 'work' | 'rest'
type Point = { x: number; y: number }

/** Wiersze listy w układzie szerokim (rok osobno) albo wąskim. */
const wideRows = () => innerWidth >= 760

/** Czeka na fonty (potrzebne do rysowania na canvasie), ale najwyżej 2,5 s. */
function fontsReady() {
  const f = fonts()
  const load = Promise.all([`600 28px ${f.sans}`, `500 20px ${f.mono}`].map((spec) => document.fonts.load(spec).catch(() => [])))
  return Promise.race([load, new Promise((r) => setTimeout(r, 2500))])
}

const dprNow = () => Math.min(devicePixelRatio || 1, 1.75)

/** Czy prostokąt choć trochę widać w oknie. */
const inView = (r: Rect) => r.y + r.h > 0 && r.y < innerHeight && r.x + r.w > 0 && r.x < innerWidth

/** Kółko w pikselach (Firefox potrafi podawać je w liniach albo stronach). */
const wheelPx = (e: WheelEvent) => e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1)

// ===== Podpowiedź „przepchnij dalej” (↑ Home / ↓ About / ↑ Work) =====
function createPull() {
  const el = { up: $('pull-up'), dn: $('pull-dn') }
  return {
    label(up: string, dn: string) {
      el.up.querySelector('b')!.textContent = up
      el.dn.querySelector('b')!.textContent = dn
    },
    set(dir: -1 | 1, p: number) {
      ;(dir < 0 ? el.up : el.dn).style.setProperty('--p', p.toFixed(3))
    },
    clear() {
      el.up.style.setProperty('--p', '0')
      el.dn.style.setProperty('--p', '0')
    },
  }
}

/**
 * Zwykły przewijany element (reszta strony, lista bez WebGL): kiedy stoi na górze albo na dole,
 * a kółko albo palec dalej pcha w tę stronę, po chwili przechodzimy do sąsiedniej sekcji.
 */
function edgeScroll(el: HTMLElement, up: (() => void) | null, down: (() => void) | null, show: (dir: -1 | 1, p: number) => void) {
  const LIMIT = 220 // ile kółka (px) za brzegiem
  const SWIPE = 110 // ile palca (px) za brzegiem
  let push = 0, dir: -1 | 0 | 1 = 0, timer = 0
  const atTop = () => el.scrollTop <= 0
  const atBottom = () => el.scrollTop + el.clientHeight >= el.scrollHeight - 1
  function view(d: -1 | 1, p: number) {
    show(d, p)
    el.style.translate = p > 0 ? `0 ${(d < 0 ? 1 : -1) * p * 36}px` : '' // lekki „gumowy” odjazd
  }
  function reset() {
    if (dir) view(dir, 0)
    push = 0
    dir = 0
  }
  function fire(d: -1 | 1) {
    reset()
    ;(d < 0 ? up : down)?.()
  }

  // palec: pociągnięcie w dół na samej górze albo w górę na samym dole
  let y0 = 0, top0 = false, bottom0 = false, armed: -1 | 0 | 1 = 0
  el.addEventListener('touchstart', (e) => {
    y0 = e.touches[0]?.clientY ?? 0
    top0 = atTop()
    bottom0 = atBottom()
    armed = 0
  }, { passive: true })
  el.addEventListener('touchmove', (e) => {
    const dy = (e.touches[0]?.clientY ?? 0) - y0
    if (up && top0 && atTop() && dy > 0) {
      dir = -1
      view(-1, Math.min(1, dy / SWIPE))
      armed = dy > SWIPE ? -1 : 0
    } else if (down && bottom0 && atBottom() && dy < 0) {
      dir = 1
      view(1, Math.min(1, -dy / SWIPE))
      armed = -dy > SWIPE ? 1 : 0
    } else if (dir) reset()
  }, { passive: true })
  el.addEventListener('touchend', () => {
    if (armed) fire(armed)
    else reset()
    armed = 0
  })

  return {
    /** Zwraca true, jeśli kółko pchało za brzeg (wtedy strona się nie przewija). */
    wheel(e: WheelEvent): boolean {
      const dy = wheelPx(e)
      clearTimeout(timer)
      timer = window.setTimeout(reset, 260)
      const d: -1 | 0 | 1 = dy < 0 && up && atTop() ? -1 : dy > 0 && down && atBottom() ? 1 : 0
      if (!d) {
        reset()
        return false
      }
      e.preventDefault()
      if (dir !== d) reset()
      dir = d
      push += Math.abs(dy)
      view(d, Math.min(1, push / LIMIT))
      if (push >= LIMIT) fire(d)
      return true
    },
  }
}

// ===== Pasek u góry =====
function setupBar() {
  document.querySelectorAll<HTMLElement>('.hb').forEach((b) => {
    const label = b.querySelector<HTMLElement>('.lb')
    if (!label) return
    b.addEventListener('pointerenter', () => scramble(label))
    b.addEventListener('focus', () => scramble(label))
  })
}

// ===== Kontakt: kopiowanie maila =====
function setupContact() {
  const btn = $<HTMLButtonElement>('copy')
  let timer = 0
  btn.addEventListener('click', async () => {
    const text = btn.dataset.copy ?? ''
    try {
      await navigator.clipboard.writeText(text)
      btn.textContent = 'Copied ✓'
    } catch {
      // bez dostępu do schowka: zaznaczamy adres, żeby dało się go skopiować ręcznie
      getSelection()?.selectAllChildren($('em'))
      btn.textContent = 'Press Ctrl+C'
    }
    clearTimeout(timer)
    timer = window.setTimeout(() => (btn.textContent = 'Copy'), 1800)
  })
}

export async function start(): Promise<void> {
  if (!projects.length) throw new Error('Brak projektów: dodaj folder w src/content/projects (instrukcja w src/content/README.md)')

  createCursor($('cursor'))
  setupBar()
  setupContact()
  await fontsReady()

  const heroEl = $('top'), workEl = $('work'), restEl = $('rest')
  const canvas = $<HTMLCanvasElement>('gl'), stage = $('stage'), rowsEl = $('rows'), hint = $('hint')
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false })
  const maxTex = gl ? Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE) as number) : 2048
  let atlas = await buildAtlas(projects, maxTex)
  let rows = buildRows(projects, atlas.images, wideRows(), maxTex)

  const n = projects.length
  const tag = createTag(projects)
  const pullUI = createPull()
  const ruler = createRuler($<HTMLCanvasElement>('rl'))
  const caseView = createCase($('case'), $('skin'), projects, {
    prev: () => switchTo((caseView.index + n - 1) % n),
    next: () => switchTo((caseView.index + 1) % n),
    close: () => requestClose(),
  })

  let grid: Grid | null = null
  try {
    if (gl) {
      grid = createGrid(canvas, gl, projects, atlas, rows, {
        open: (i) => showProject(i),
        close: () => requestClose(),
        hover: (i, x, y) => tag.hover(i, x, y),
        interact: () => hint.classList.add('off'),
        exit: (dir) => void goTo(dir < 0 ? 'hero' : 'rest'),
        pull: (dir, p) => pullUI.set(dir, p),
        travel: (hero, rest) => {
          heroEl.style.transform = `translateY(${hero}px)`
          restEl.style.transform = `translateY(${rest}px)`
        },
      })
      grid.release(true) // zwykły widok od razu (bez wygięcia „pod hero”)
    }
  } catch (err) {
    console.error(err)
    grid = null
  }
  const one = !!grid // jeden wspólny ekran dla całej strony
  document.documentElement.classList.toggle('one', one)
  // treść hero i About: na wspólnym ekranie rysuje ją soczewka siatki, a bez WebGL-owej siatki zostaje sama lupa na zdaniu
  let heroLayer: Layer | null = null
  let restLayer: Layer | null = null
  let nameLens: NameLens | null = null
  if (grid) {
    const g = grid
    heroLayer = createLayer(heroEl, $('hn'), (p) => g.setPage('hero', p), (r) => g.pageRect('hero', r))
    // About i Contact mają na razie dwie wersje: zwykły tekst (domyślnie) i tekst w soczewce (?about=lens)
    if (new URLSearchParams(location.search).get('about') === 'lens') restLayer = createLayer(restEl, null, (p) => g.setPage('rest', p), (r) => g.pageRect('rest', r))
  } else {
    try {
      nameLens = createNameLens($('hn'))
    } catch (err) {
      console.error(err)
    }
    if (nameLens) {
      const nl = nameLens
      new ResizeObserver(() => nl.layout()).observe($('hn'))
    }
  }
  if (import.meta.env.DEV) Object.assign(window, { __grid: grid }) // do podglądu w konsoli podczas pracy
  // lista z prawdziwymi miniaturami: tylko gdy przeglądarka nie ma WebGL (inaczej lista jest w siatce)
  const list = createList(rowsEl, projects, atlas.thumbs, (i) => showProject(i, list.thumbRect(i)))

  // ===== Widok Work: siatka albo lista =====
  let view: View = 'grid'
  let gridOn = false // czy warstwa Work jest teraz na ekranie (albo w nią wchodzimy)
  let covered = false // czy zasłania ją otwarty pop-up
  const sync = () => {
    if (grid) grid.visible = gridOn && !covered
  }
  function measure() {
    if (!grid) return
    const w = stage.clientWidth, h = stage.clientHeight
    if (rows.wide !== wideRows()) {
      rows = buildRows(projects, atlas.images, wideRows(), maxTex)
      grid.setRows(rows)
    }
    grid.resize(w, h, dprNow())
    grid.place(0, workEl.offsetTop) // offsetTop nie liczy przesunięcia z animacji, więc to zawsze miejsce w spoczynku
    ruler.resize(w, h, dprNow())
    grid.scroll(restEl.scrollTop)
    heroEl.style.transform = '' // rozmiar okna zmieniony w trakcie przejazdu: grid.resize właśnie go zakończył
    heroLayer?.draw()
    restLayer?.draw()
  }
  function setView(v: View) {
    view = grid ? v : 'list'
    grid?.setView(view, !gridOn)
    $('vg').setAttribute('aria-pressed', String(view === 'grid'))
    $('vl').setAttribute('aria-pressed', String(view === 'list'))
  }
  $('vg').addEventListener('click', () => setView('grid'))
  $('vl').addEventListener('click', () => setView('list'))
  if (grid) rowsEl.remove()
  else {
    stage.hidden = true
    rowsEl.hidden = false
    $<HTMLButtonElement>('vg').disabled = true
    $('vg').title = 'The grid needs WebGL, which this browser does not support'
  }
  // jasny / ciemny motyw: kolory z CSS zmieniają się same, a canvasy trzeba narysować od nowa
  let themed = 0
  createTheme(async () => {
    const id = ++themed
    nameLens?.setTheme()
    heroLayer?.draw()
    restLayer?.draw()
    if (!grid) return
    const next = await buildAtlas(projects, maxTex)
    if (id !== themed) return // w międzyczasie ktoś przełączył jeszcze raz
    atlas = next
    rows = buildRows(projects, atlas.images, wideRows(), maxTex)
    ruler.setTheme()
    grid.setTheme(atlas, rows)
  })
  new ResizeObserver(() => measure()).observe(stage)
  measure()
  // telefon (też obrócony) zaczyna od listy, większe ekrany od siatki; przełącznik jest w rogu
  const phone = matchMedia('(max-width: 767px), (pointer: coarse) and (max-height: 500px)').matches
  setView(phone ? 'list' : 'grid')

  // ===== Tryby i przejścia =====
  const address = createAddress(projects.map((p) => p.slug))
  let mode: Mode = 'hero'
  let busy = false // trwa przejście między trybami
  let quiet = false // po przejściu kółko chwilę nic nie robi (touchpad jeszcze „dojeżdża”)
  let quietTimer = 0
  let restSection = 'about' // która część reszty strony jest teraz na ekranie
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('nav a[href^="#"]'))
  function markNav() {
    const id = mode === 'work' ? 'work' : mode === 'rest' ? restSection : ''
    links.forEach((a) => a.setAttribute('aria-current', String(a.hash === `#${id}`)))
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) if (e.isIntersecting) restSection = e.target.id
      markNav()
    },
    { root: restEl, rootMargin: '-40% 0px -55% 0px' },
  )
  io.observe($('about'))
  io.observe($('contact'))

  function armQuiet() {
    quiet = true
    clearTimeout(quietTimer)
    quietTimer = window.setTimeout(() => (quiet = false), 160)
  }

  /** Stan warstw po przejściu (albo od razu, na starcie). */
  function settle(m: Mode) {
    mode = m
    heroEl.classList.toggle('gone', m !== 'hero')
    heroEl.classList.remove('holed')
    workEl.classList.toggle('up', m === 'rest' && !one)
    restEl.classList.toggle('gone', one && m !== 'rest')
    heroEl.style.transform = restEl.style.transform = ''
    heroEl.inert = m !== 'hero'
    workEl.inert = m !== 'work'
    restEl.inert = m !== 'rest'
    document.body.dataset.mode = m
    document.body.classList.toggle('named', m !== 'hero') // imię w pasku tylko wtedy, gdy nie widać dużego imienia
    gridOn = one || m === 'work'
    sync()
    pullUI.clear()
    if (m === 'work') pullUI.label('Home', 'About')
    if (m === 'rest') pullUI.label('Work', '')
    markNav()
  }

  /** Przewija resztę strony do sekcji (null = na samą górę). */
  function scrollRest(id: string | null, smooth: boolean) {
    const el = id ? document.getElementById(id) : null
    const bar = one ? 0 : workEl.offsetTop // Work zaczyna się tuż pod paskiem
    restEl.scrollTo({ top: el ? Math.max(0, el.offsetTop - bar) : 0, behavior: smooth && !red ? 'smooth' : 'instant' })
  }

  /** Hero odjeżdża w górę, a od dołu wjeżdża pod nim Work albo reszta strony (down), albo odwrotnie. */
  async function slideHero(down: boolean, other: HTMLElement) {
    // przesunięcie o wysokość pod paskiem: dolna krawędź hero i górna krawędź Work stykają się przez cały ruch
    const h = innerHeight - workEl.offsetTop
    heroEl.classList.remove('gone')
    const opts: KeyframeAnimationOptions = { duration: red ? 1 : 900, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' }
    const away = `translateY(${-h}px)`
    const a = heroEl.animate([{ transform: down ? 'none' : away }, { transform: down ? away : 'none' }], opts)
    // Work jedzie razem z hero (jak slajdy), reszta strony tylko lekko podjeżdża i się rozjaśnia
    const toWork = other === workEl
    const below = toWork ? [{ transform: `translateY(${h}px)` }, { transform: 'none' }] : [{ transform: 'translateY(14vh)', opacity: 0.3 }, { transform: 'none', opacity: 1 }]
    const b = other.animate(down ? below : [...below].reverse(), opts)
    if (toWork) restEl.style.visibility = 'hidden' // About leży pod spodem: nie może mignąć
    await Promise.all([a.finished, b.finished])
    return () => {
      a.cancel()
      b.cancel()
      restEl.style.visibility = ''
    }
  }

  /** Work odjeżdża w górę i odsłania resztę (down) albo zjeżdża z góry i ją zasłania. */
  async function slide(down: boolean) {
    const h = workEl.offsetHeight + workEl.offsetTop
    workEl.classList.remove('up')
    const opts: KeyframeAnimationOptions = { duration: red ? 1 : 850, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' }
    const off = `translateY(${-h}px)`
    const a = workEl.animate([{ transform: down ? 'none' : off }, { transform: down ? off : 'none' }], opts)
    // reszta strony lekko „podjeżdża” od dołu, jakby była dalej
    const b = restEl.animate(
      [
        { transform: down ? 'translateY(14vh)' : 'none', opacity: down ? 0.3 : 1 },
        { transform: down ? 'none' : 'translateY(14vh)', opacity: down ? 1 : 0.3 },
      ],
      opts,
    )
    await Promise.all([a.finished, b.finished])
    return () => {
      a.cancel()
      b.cancel()
    }
  }

  /** Przejdź do trybu next. anchor: sekcja reszty strony (about, contact). */
  async function goTo(next: Mode, anchor?: string) {
    if (busy || caseView.isOpen) return
    if (next === mode) {
      if (next === 'rest' && anchor) scrollRest(anchor, true)
      return
    }
    busy = true
    const prev = mode
    tag.hover(null, 0, 0)
    pullUI.clear()
    let done: (() => void) | null = null

    if (next === 'rest') scrollRest(anchor ?? null, false)
    if (grid) {
      // jeden ekran: kamera przejeżdża, a treść hero i About jedzie razem z nią (zdarzenie travel)
      grid.scroll(restEl.scrollTop)
      heroEl.classList.toggle('gone', prev !== 'hero' && next !== 'hero')
      restEl.classList.toggle('gone', prev !== 'rest' && next !== 'rest')
      document.body.classList.add('moved')
      document.body.dataset.mode = next // przełącznik widoku i narożniki od razu gasną albo wracają
      document.body.classList.toggle('named', next !== 'hero')
      await grid.travel(next)
    } else if (prev === 'hero') {
      // pod hero czeka Work albo reszta strony; hero odjeżdża w górę, a ona wjeżdża od dołu
      workEl.classList.toggle('up', next === 'rest')
      if (next === 'work') {
        rowsEl.scrollTop = 0
        gridOn = true
        sync()
      }
      done = await slideHero(true, next === 'work' ? workEl : restEl)
    } else if (next === 'hero') {
      document.body.classList.remove('named')
      done = await slideHero(false, prev === 'work' ? workEl : restEl)
    } else if (prev === 'work') {
      done = await slide(true) // Work → reszta
    } else {
      // reszta → Work
      gridOn = true
      sync()
      done = await slide(false)
    }

    settle(next)
    done?.()
    busy = false
    armQuiet()
    // adres pokazuje, gdzie jesteśmy (odświeżenie strony wraca w to samo miejsce)
    const hash = next === 'work' ? '#work' : next === 'rest' ? `#${anchor ?? 'about'}` : ''
    history.replaceState(history.state, '', address.home(hash))
    // fokus w nowej warstwie: klawiatura (strzałki, Page Down) działa od razu
    if (next === 'work') (grid ? canvas : rowsEl).focus({ preventScroll: true })
    else if (next === 'rest') restEl.focus({ preventScroll: true })
    else heroEl.querySelector<HTMLElement>('.btn')?.focus({ preventScroll: true })
  }

  restEl.addEventListener('scroll', () => {
    grid?.scroll(restEl.scrollTop)
    restLayer?.aim()
  }, { passive: true })

  // ===== Kółko, palec, linki =====
  const rowsEdge = grid ? null : edgeScroll(rowsEl, () => void goTo('hero'), () => void goTo('rest'), (d, p) => pullUI.set(d, p))
  const restEdge = edgeScroll(restEl, () => void goTo('work'), null, (d, p) => {
    pullUI.set(d, p)
    if (restLayer) grid?.tug(p * 36) // treść rysuje siatka, więc „guma” też jest po jej stronie
  })
  addEventListener(
    'wheel',
    (e) => {
      if (caseView.isOpen || e.ctrlKey) return // pop-up przewija się sam; Ctrl + kółko to zoom przeglądarki
      if (busy || quiet) {
        e.preventDefault()
        if (quiet) armQuiet()
        return
      }
      if (mode === 'hero') {
        e.preventDefault()
        if (wheelPx(e) > 2) void goTo('work')
      } else if (mode === 'work') {
        if (grid) {
          e.preventDefault()
          grid.wheel(e)
        } else rowsEdge?.wheel(e)
      } else if (!restEdge.wheel(e) && !restEl.contains(e.target as Node)) {
        // kółko nad paskiem u góry też przewija resztę strony
        e.preventDefault()
        restEl.scrollBy({ top: wheelPx(e) })
      }
    },
    { passive: false },
  )
  // hero na dotyku: przesunięcie palcem w górę otwiera Work
  let swipe: Point | null = null
  heroEl.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse') swipe = { x: e.clientX, y: e.clientY }
  })
  heroEl.addEventListener('pointerup', (e) => {
    if (swipe && swipe.y - e.clientY > 50) void goTo('work')
    swipe = null
  })
  heroEl.addEventListener('pointercancel', () => (swipe = null))

  // linki do sekcji (pasek, przyciski w hero, stopka): zamiast skoku po stronie przejście między trybami
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]')
    if (!a || caseView.isOpen) return
    const id = a.hash.slice(1)
    if (id === 'top') void goTo('hero')
    else if (id === 'work') void goTo('work')
    else if (id === 'about' || id === 'contact') void goTo('rest', id)
    else return
    e.preventDefault()
  })

  // ===== Pop-up projektu =====
  // Link do projektu: adres strony + folder projektu (np. …/hotb26/), patrz src/lib/address.ts.
  // Otwarcie dopisuje wpis do historii, więc przycisk „wstecz” (np. na telefonie) zamyka pop-up.
  let fromHistory = false // projekt otwiera się z adresu/historii: nie dopisujemy nowego wpisu
  let morph = true // czy pop-up ma wyrosnąć z kafla (nie, gdy otwieramy prosto z linku)

  /** Skąd pop-up ma wyrosnąć: obrazek projektu w siatce/liście, o ile go widać. */
  function origin(i: number): Rect | null {
    if (grid) {
      if (mode !== 'work') return null
      const r = grid.imageRect(i)
      return inView(r) ? r : null
    }
    return list.thumbRect(i)
  }

  /** Pokaż projekt i (siatka już do niego leci albo klik przyszedł z listy). */
  function showProject(i: number, from?: Rect | null) {
    const url = address.of(i)
    address.title(projects[i]!.title)
    if (caseView.isOpen) {
      caseView.swap(i)
      if (!fromHistory) history.replaceState(history.state, '', url)
    } else {
      const rect = morph ? (from === undefined ? origin(i) : from) : null
      void caseView.open(i, rect).then(() => {
        if (!caseView.isOpen) return
        covered = true // siatka jest zasłonięta: nie rysujemy jej na próżno
        sync()
      })
      if (!fromHistory) history.pushState({ case: true }, '', url)
    }
    fromHistory = false
    morph = true
  }
  /** Poprzedni / następny projekt w otwartym pop-upie (siatka za nim też przelatuje). */
  function switchTo(i: number) {
    if (grid && mode === 'work') grid.open(i)
    else showProject(i)
  }
  /** Zamknij pop-up. Jeśli otwarcie dopisało wpis do historii, cofamy się (zamknie go popstate). */
  function requestClose() {
    if (!caseView.isOpen) {
      grid?.unzoom()
      return
    }
    if (history.state?.case) history.back()
    else {
      history.replaceState(null, '', address.home(mode === 'work' ? '#work' : ''))
      void closeCase()
    }
  }
  async function closeCase() {
    if (!caseView.isOpen) return
    const i = caseView.index
    address.title(null)
    covered = false
    sync()
    await caseView.close(() => origin(i))
    grid?.unzoom()
  }
  addEventListener('popstate', () => {
    const i = address.project()
    if (i < 0) void closeCase()
    else if (i !== caseView.index) {
      fromHistory = true
      if (grid && mode === 'work') grid.open(i)
      else showProject(i)
    }
  })

  // ===== Klawiatura =====
  const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (caseView.isOpen) requestClose()
      return
    }
    if (caseView.isOpen || busy || e.altKey || e.ctrlKey || e.metaKey) return
    const t = e.target instanceof Element ? e.target : null
    const onControl = !!t?.closest('a, button, input, textarea, select')
    if (mode === 'hero') {
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !onControl)) {
        e.preventDefault()
        void goTo('work')
      }
      return
    }
    if (mode === 'rest') {
      // na samej górze About: w górę wraca do Work
      if (restEl.scrollTop <= 0 && (e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === 'Home')) {
        e.preventDefault()
        void goTo('work')
      }
      return
    }
    // Work
    if (e.key === 'PageUp' || e.key === 'Home') {
      e.preventDefault()
      void goTo('hero')
      return
    }
    if (e.key === 'PageDown' || e.key === 'End') {
      e.preventDefault()
      void goTo('rest')
      return
    }
    if (!grid) return // lista bez WebGL przewija się sama
    const dir = ARROWS[e.key]
    if (dir) {
      e.preventDefault()
      if (dir[1] < 0 && grid.atEdge(-1)) void goTo('hero')
      else if (dir[1] > 0 && grid.atEdge(1)) void goTo('rest')
      else grid.nudge(dir[0], dir[1])
    } else if ((e.key === 'Enter' || e.key === ' ') && t === canvas) {
      e.preventDefault()
      grid.openCenter()
    }
  })

  // ===== Start: tryb z adresu (…/#work, …/#about, …/hotb26/) albo hero =====
  const start = location.hash.slice(1)
  const linked = address.project()
  if (linked >= 0 || start === 'work') {
    settle('work')
  } else if (start === 'about' || start === 'contact') {
    settle('rest')
    scrollRest(start, false)
    grid?.scroll(restEl.scrollTop)
    void grid?.travel('rest', true)
  } else {
    settle('hero')
    void grid?.travel('hero', true)
  }
  if (linked >= 0) {
    history.replaceState(history.state, '', address.of(linked)) // dawny link …/#hotb26 zamieniamy na nowy
    fromHistory = true
    morph = false
    grid?.focusOn(linked)
    showProject(linked)
  }

  // ===== Jedna pętla animacji: każda część rysuje tylko wtedy, gdy coś się u niej zmieniło =====
  const loop = (now: number) => {
    if (grid?.frame(now)) ruler.draw(grid.cam)
    if (mode === 'hero' || busy) nameLens?.frame()
    list.frame()
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
}
