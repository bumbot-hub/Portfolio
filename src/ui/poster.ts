// Plakat rozłożony na warstwy (sekcja z `poster` w project.ts).
// Przeniesione z ExplodedPoster.jsx (branch feat/fullscreen-home), tylko bez GSAP.
//
// Na desktopie sekcja przykleja się do ekranu. Gdy się przyklei, plakat sam (bez przewijania) obraca się i rozjeżdża
// na warstwy, a przewijanie jest na ten czas zablokowane. Potem jeden obrót kółka
// (albo strzałka) = jedna warstwa razem z opisem, a za ostatnią plakat sam się składa.
// Przycisk „Skip” od razu przenosi do następnej sekcji.
// Telefon i „mniej ruchu” w ustawieniach systemu: bez przyklejania, od razu widok rozłożony.
//
// Strojenie: liczby poniżej, a krycie przy przejściach: .xp-layer w app.css.

import type { Poster, PosterLayer } from '../data/types'
import { esc } from '../lib/dom'
import { reducedMotion as red } from '../lib/motion'

const TILT = 48 // pochylenie w widoku izometrycznym (stopnie)
const SPIN = -28 // obrót w płaszczyźnie plakatu (stopnie)
const ISO_SCALE = 0.78 // zmniejszenie w widoku izometrycznym
const BELOW = 0.5 // krycie tła i poprzedniej warstwy pod podświetloną (pozostałych nie widać wcale)

const OPEN = 900 // ile trwa samoczynne rozłożenie (ms)
const CLOSE = 600 // i złożenie (ms)
const GLIDE = 70 // jak szybko warstwy zmieniają wysokość przy przechodzeniu (ms, mniej = szybciej)
// Długość sekcji w vh: rozłożony plakat, każda warstwa, złożenie. Kółko i tak skacze co warstwę, STEP czuć tylko przy palcu i pasku.
const LEAD = 30
const STEP = 18
const TAIL = 35

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
/** Postęp odcinka a→b osi czasu (0–1). */
const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a))
const inOut = (x: number) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2)
const pad = (v: number) => String(v).padStart(2, '0')

const wide = matchMedia('(min-width: 821px)')
const pinned = () => !red && wide.matches

/**
 * HTML sekcji z plakatem. `head` = nagłówek i tekst sekcji, `after` = akapity pod listą warstw.
 * Zwraca też pliki, które zostały użyte (żeby nie pojawiły się drugi raz na końcu pop-upu).
 */
export function posterHtml(poster: Poster, files: Record<string, string>, head: string, after: string, label: string, zoom: (src: string, alt: string, lazy?: boolean, cap?: string) => string) {
  const used: string[] = []
  const flatSrc = files[poster.file]
  if (flatSrc) used.push(flatSrc)
  const layerSrc = poster.layers.map((l) => (l.file ? files[l.file] : undefined))
  layerSrc.forEach((s) => s && used.push(s))
  const focusSrc = poster.layers.map((l) => (l.focusFile ? files[l.focusFile] : undefined))
  focusSrc.forEach((s) => s && used.push(s))
  // dopóki choć jednej warstwy brakuje, na wierzchu leży cały plakat (widać go na początku i na końcu)
  const showFlat = !!flatSrc && layerSrc.some((s) => !s)

  const note = (l: PosterLayer) => {
    const text = [l.note ?? []].flat().map((t) => `<p>${esc(t)}</p>`).join('')
    const pics = (l.images ?? [])
      .map((im) => {
        const src = files[im.file]
        if (src) used.push(src)
        if (src) return `<div class="xp-pic">${zoom(src, `${label}: ${im.caption ?? l.title}`, false, im.caption ?? l.title)}</div>`
        return import.meta.env.DEV ? `<div class="xp-pic xp-miss">${esc(im.file)}</div>` : ''
      })
      .join('')
    return text || pics ? `<div class="xp-note">${text}${pics}</div>` : ''
  }
  const list = poster.layers
    .map((l, i) => `<li class="xp-item"><span class="xp-num">${pad(i + 1)}</span><div class="xp-body"><b>${esc(l.title)}</b>${note(l)}</div></li>`)
    .join('')
  // na telefonie focusFile nigdy nie widać, więc lazy = w ogóle się nie pobiera
  const stack = poster.layers
    .map((l, i) => {
      const src = layerSrc[i]
      const inner = src ? `<img src="${esc(src)}" alt="" draggable="false">` : `<span class="xp-ph">${pad(i + 1)} · ${esc(l.title)}</span>`
      const focus = focusSrc[i] ? `<img class="xp-focus" src="${esc(focusSrc[i]!)}" alt="" draggable="false"${pinned() ? '' : ' loading="lazy"'}>` : ''
      return `<div class="xp-layer${i === 0 ? ' xp-base' : ''}${focus ? ' has-focus' : ''}" style="--i:${i}">${inner}${focus}</div>`
    })
    .join('')
  const flat = showFlat
    ? `<div class="xp-layer xp-flat" style="--i:${poster.layers.length}"><img src="${esc(flatSrc!)}" alt="" draggable="false"></div>`
    : ''

  const html =
    `<div class="xp${pinned() ? '' : ' static'}" style="--n:${poster.layers.length};--scroll:${LEAD + STEP * poster.layers.length + TAIL}vh"><div class="xp-pin">` +
    `<div class="st">${head}<ol class="xp-list" aria-label="${esc(label)}: layers">${list}</ol>${after}</div>` +
    `<div class="xp-scene" aria-hidden="true"><div class="xp-stack">${stack}${flat}</div></div>` +
    `<button class="xp-skip">Skip ↓</button>` +
    `</div></div>`
  return { html, used }
}

/** Steruje wszystkimi plakatami w przewijanym pop-upie `scroller`. */
export function createPosters(scroller: HTMLElement) {
  let raf = 0
  const state = new WeakMap<HTMLElement, { o: number; at: number; busy: boolean; vh: number; low: boolean; lv: number[]; t: number }>() // o: 0 = złożony, 1 = rozłożony; lv: wysokości warstw

  /** Blokada przewijania na czas rozkładania: miejsce, w którym pop-up ma stać. */
  let lock: { x: HTMLElement; top: number } | null = null
  const locked = () => !!lock?.x.isConnected && !scroller.hidden
  const hold = () => {
    if (lock && locked() && Math.abs(scroller.scrollTop - lock.top) > 1) scroller.scrollTop = lock.top
  }

  /** Rysuje klatkę dla postępu przewijania p; zwraca true, dopóki plakat jeszcze się rozkłada albo składa. */
  function paint(x: HTMLElement, p: number, now: number) {
    const stack = x.querySelector<HTMLElement>('.xp-stack')!
    const layers = Array.from(x.querySelectorAll<HTMLElement>('.xp-layer:not(.xp-flat)'))
    const flat = x.querySelector<HTMLElement>('.xp-flat')
    const items = Array.from(x.querySelectorAll<HTMLElement>('.xp-item'))
    const n = layers.length

    const vh = p * (LEAD + STEP * n + TAIL) // ile już przewinięto, w vh
    const open = p > 0 && vh < LEAD + STEP * n
    const st = state.get(x) ?? { o: 0, at: now, busy: false, vh: 0, low: false, lv: [], t: 0 }
    const goal = open ? 1 : 0
    const dt = st.busy ? now - st.at : 0 // pierwsza klatka ruchu: czas od ostatniego przewinięcia się nie liczy
    if (st.o < goal) st.o = Math.min(1, st.o + dt / OPEN)
    else if (st.o > goal) st.o = Math.max(0, st.o - dt / CLOSE)
    const busy = st.o !== goal
    if (open && busy && !st.busy) {
      // Sekcja stoi przyklejona, więc cofnięcie do jej początku (albo końca, gdy ktoś wraca z dołu) jest niewidoczne,
      // a po odblokowaniu żadna warstwa nie jest pominięta.
      const px = innerHeight / 100
      const at = st.vh > vh ? (LEAD + STEP * n) * px - 2 : 2
      lock = { x, top: Math.round(scroller.scrollTop - vh * px + at) }
      hold()
    } else if (!busy && lock?.x === x) lock = null
    st.vh = vh
    st.at = now
    st.busy = busy
    state.set(x, st)

    const rot = inOut(seg(st.o, 0, 0.55)) // 0 = płasko, 1 = widok izometryczny
    const e = inOut(seg(st.o, 0.4, 1)) // rozjazd warstw
    const active = open && !busy && vh >= LEAD ? Math.min(n - 1, Math.floor((vh - LEAD) / STEP)) : -1 // która warstwa

    // Wysokości: rozłożony plakat ma n poziomów, a przy pojedynczych warstwach tylko trzy (0 tło, 1 poprzednia, 2 aktualna).
    // Następna czeka niewidoczna nad swoim miejscem. Składanie z tego widoku też nie wychodzi ponad trzy poziomy.
    if (active >= 0) st.low = true
    else if (open || !busy) st.low = false
    const level = (i: number) => {
      if (!st.low) return i
      if (active < 0) return (i * 2) / (n - 1)
      if (i === 0) return 0
      if (i > active) return Math.min(active + 1, 2) + 1.3
      return i === active ? Math.min(active, 2) : i === active - 1 ? 1 : 0.5
    }
    const want = [...layers.map((_, i) => level(i)), st.low ? 2 : n - 1] // ostatnia: wysokość całości, do ustawienia w kadrze
    const k = st.lv.length ? 1 - Math.exp(-Math.min(50, now - st.t || 16) / GLIDE) : 1
    st.lv = want.map((v, i) => {
      const next = (st.lv[i] ?? v) + (v - (st.lv[i] ?? v)) * k
      return Math.abs(v - next) < 0.004 ? v : next
    })
    st.t = now
    const moving = st.lv.some((v, i) => v !== want[i])
    layers.forEach((l, i) => l.style.setProperty('--lv', String(st.lv[i])))
    stack.style.setProperty('--top', String(st.lv[n]))

    stack.style.setProperty('--rx', String(TILT * rot))
    stack.style.setProperty('--rz', String(SPIN * rot))
    stack.style.setProperty('--s', String(1 - (1 - ISO_SCALE) * rot))
    stack.style.setProperty('--e', String(e))
    if (flat) flat.style.opacity = String(1 - seg(st.o, 0.25, 0.55))
    // przy pojedynczej warstwie widać najwyżej trzy: tło, poprzednią i aktualną
    const under = (i: number) => i < active && (i === 0 || i === active - 1)
    layers.forEach((l, i) => (l.style.opacity = active < 0 || i === active ? '1' : under(i) ? String(BELOW) : '0'))
    x.classList.toggle('focusing', active >= 0)
    items.forEach((it, i) => it.classList.toggle('on', i === active))
    layers.forEach((l, i) => {
      l.classList.toggle('on', i === active)
      l.classList.toggle('off', active >= 0 && i > active) // jeszcze nie położona
    })
    return busy || moving
  }

  /** Bez przyklejania (telefon / mniej ruchu): wygląd ustawia sam CSS, więc czyścimy to, co wpisał JS. */
  function setStatic(x: HTMLElement, on: boolean) {
    x.classList.toggle('static', on)
    state.delete(x)
    if (lock?.x === x) lock = null
    if (!on) return
    x.classList.remove('focusing')
    x.querySelector<HTMLElement>('.xp-stack')?.removeAttribute('style')
    x.querySelectorAll<HTMLElement>('.xp-layer').forEach((l) => {
      l.style.opacity = ''
      l.style.removeProperty('--lv')
      l.classList.remove('on', 'off')
    })
    x.querySelectorAll('.xp-item').forEach((it) => it.classList.remove('on'))
  }

  function update() {
    raf = 0
    const now = performance.now()
    let busy = false
    for (const x of Array.from(scroller.querySelectorAll<HTMLElement>('.xp:not(.static)'))) {
      const pin = x.querySelector<HTMLElement>('.xp-pin')!
      const top = parseFloat(getComputedStyle(pin).top) || 0 // tu przykleja się plakat (pod paskiem u góry)
      const total = x.offsetHeight - pin.offsetHeight // ile przewijania trwa animacja
      const p = total > 0 ? clamp01((top - x.getBoundingClientRect().top) / total) : 0
      if (paint(x, p, now)) busy = true
    }
    if (busy) schedule()
  }
  function schedule() {
    if (!raf) raf = requestAnimationFrame(update)
  }

  scroller.addEventListener(
    'scroll',
    () => {
      hold() // np. przeciąganie paska przewijania albo rozpęd
      schedule()
    },
    { passive: true },
  )
  /** Dokąd przeskoczyć o jedną warstwę; null = plakat nie jest rozłożony na ekranie, więc przewija przeglądarka. */
  function stepTo(dir: number): number | null {
    if (scroller.hidden) return null
    for (const x of Array.from(scroller.querySelectorAll<HTMLElement>('.xp:not(.static)'))) {
      const pin = x.querySelector<HTMLElement>('.xp-pin')!
      const px = innerHeight / 100
      const done = (parseFloat(getComputedStyle(pin).top) || 0) - x.getBoundingClientRect().top // przewinięte piksele
      const n = x.querySelectorAll('.xp-item').length
      const vh = done / px
      if (done <= 0 || vh >= LEAD + STEP * n) continue
      const next = (vh < LEAD ? -1 : Math.min(n - 1, Math.floor((vh - LEAD) / STEP))) + dir
      if (next < -1) return null // w górę z rozłożonego plakatu: wyjście z sekcji
      const at = next < 0 ? 2 : next >= n ? (LEAD + STEP * n) * px + 2 : (LEAD + STEP * (next + 0.5)) * px
      return scroller.scrollTop - done + at
    }
    return null
  }

  // Kółko: jeden ruch = jedna warstwa, bez względu na siłę. Rozpęd touchpada (coraz mniejsze delty) to wciąż ten sam ruch,
  // a przy ciągłym kręceniu kolejna warstwa wchodzi najwcześniej po REPEAT.
  const PAUSE = 150 // tyle ciszy (ms) kończy ruch
  const REPEAT = 220
  let last = 0
  let lastSize = 0
  let stepped = 0
  let mine = false // ten ruch zmienił już warstwę, więc jego reszta nie przewija strony
  scroller.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || !e.deltaY) return // ctrl + kółko to powiększanie strony
      const now = performance.now()
      const size = Math.abs(e.deltaY) * (e.deltaMode ? 33 : 1)
      const fresh = now - last > PAUSE
      const go = fresh || (size >= 80 && size >= lastSize && now - stepped > REPEAT)
      last = now
      lastSize = size
      if (go) mine = false
      if (locked()) {
        e.preventDefault()
        mine = true
        stepped = now
        return
      }
      const to = stepTo(Math.sign(e.deltaY))
      if (to === null) {
        if (mine) e.preventDefault()
        return
      }
      e.preventDefault()
      if (!go) return
      mine = true
      stepped = now
      scroller.scrollTop = to
    },
    { passive: false },
  )
  scroller.addEventListener(
    'touchmove',
    (e) => {
      if (locked() && e.cancelable) e.preventDefault()
    },
    { passive: false },
  )
  scroller.addEventListener('click', (e) => {
    const x = (e.target as Element).closest('.xp-skip')?.closest<HTMLElement>('.xp')
    if (!x) return
    lock = null // także w trakcie rozkładania
    const bar = parseFloat(getComputedStyle(x.querySelector('.xp-pin')!).top) || 0
    scroller.scrollTop += x.getBoundingClientRect().bottom - bar
  })
  let keyed = 0
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return
    const space = e.key === ' ' && !(e.target as HTMLElement).closest?.('button, a, input')
    const down = e.key === 'ArrowDown' || e.key === 'PageDown' || (space && !e.shiftKey)
    const up = e.key === 'ArrowUp' || e.key === 'PageUp' || (space && e.shiftKey)
    if (locked()) {
      if (down || up || e.key === 'Home' || e.key === 'End') e.preventDefault()
      return
    }
    const to = down || up ? stepTo(down ? 1 : -1) : null
    if (to === null) return
    e.preventDefault()
    if (e.repeat && performance.now() - keyed < REPEAT) return // przytrzymany klawisz
    keyed = performance.now()
    scroller.scrollTop = to
  })
  addEventListener('resize', schedule)
  wide.addEventListener('change', () => {
    scroller.querySelectorAll<HTMLElement>('.xp').forEach((x) => setStatic(x, !pinned()))
    schedule()
  })

  return {
    /** Po wstawieniu nowej treści: proporcje plakatu z obrazka i stan początkowy animacji. */
    init() {
      lock = null
      scroller.querySelectorAll<HTMLElement>('.xp').forEach((x) => {
        const img = x.querySelector<HTMLImageElement>('.xp-flat img, .xp-base img')
        if (!img) return
        const ratio = () => {
          if (img.naturalWidth) x.style.setProperty('--ratio', String(img.naturalWidth / img.naturalHeight))
        }
        if (img.complete) ratio()
        else img.addEventListener('load', ratio, { once: true })
      })
      update()
    },
  }
}
