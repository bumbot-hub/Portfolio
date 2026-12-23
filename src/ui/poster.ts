// Plakat rozłożony na warstwy (sekcja z `poster` w project.ts).
// Przeniesione z ExplodedPoster.jsx (branch feat/fullscreen-home), tylko bez GSAP.
//
// Na desktopie sekcja przykleja się do ekranu, a animacja idzie za przewijaniem pop-upu:
//   1. płaski plakat → 2. obrót do widoku izometrycznego → 3. warstwy rozjeżdżają się w górę
//   → 4. po kolei podświetla się każda warstwa (i jej opis na liście) → 5. plakat składa się z powrotem.
// Telefon i „mniej ruchu” w ustawieniach systemu: bez przyklejania, od razu widok rozłożony.
//
// Strojenie: liczby poniżej, a jak długo trwa przewijanie: .xp w app.css (300vh).

import type { Poster } from '../data/types'
import { esc } from '../lib/dom'
import { reducedMotion as red } from '../lib/motion'

const TILT = 56 // pochylenie w widoku izometrycznym (stopnie)
const SPIN = -38 // obrót w płaszczyźnie plakatu (stopnie)
const ISO_SCALE = 0.74 // zmniejszenie w widoku izometrycznym
const DIM = 0.18 // krycie warstw, które akurat nie są podświetlone

// Oś czasu animacji (jednostki jak w starej wersji; całość = 10,4):
// 0–1,5 obrót · 1,5–3 rozjazd · 3,2–8,2 podświetlanie po kolei · 8,6–9,6 składanie · 9,2–10,4 obrót z powrotem
const END = 10.4

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
/** Postęp odcinka a→b osi czasu (0–1). */
const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a))
const inOut = (x: number) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2)
const easeOut = (x: number) => 1 - (1 - x) ** 3
const easeIn = (x: number) => x ** 3
const pad = (v: number) => String(v).padStart(2, '0')

const wide = matchMedia('(min-width: 821px)')
const pinned = () => !red && wide.matches

/**
 * HTML sekcji z plakatem. `head` = nagłówek i tekst sekcji, `after` = akapity pod listą warstw.
 * Zwraca też pliki, które zostały użyte (żeby nie pojawiły się drugi raz na końcu pop-upu).
 */
export function posterHtml(poster: Poster, files: Record<string, string>, head: string, after: string, label: string) {
  const used: string[] = []
  const flatSrc = files[poster.file]
  if (flatSrc) used.push(flatSrc)
  const layerSrc = poster.layers.map((l) => (l.file ? files[l.file] : undefined))
  layerSrc.forEach((s) => s && used.push(s))
  // dopóki choć jednej warstwy brakuje, na wierzchu leży cały plakat (widać go na początku i na końcu)
  const showFlat = !!flatSrc && layerSrc.some((s) => !s)

  const list = poster.layers
    .map((l, i) => `<li class="xp-item"><span class="xp-num">${pad(i + 1)}</span><span><b>${esc(l.title)}</b>${l.note ? ` ${esc(l.note)}` : ''}</span></li>`)
    .join('')
  const stack = poster.layers
    .map((l, i) => {
      const src = layerSrc[i]
      const inner = src ? `<img src="${esc(src)}" alt="" draggable="false">` : `<span class="xp-ph">${pad(i + 1)} · ${esc(l.title)}</span>`
      return `<div class="xp-layer${i === 0 ? ' xp-base' : ''}" style="--i:${i}">${inner}</div>`
    })
    .join('')
  const flat = showFlat
    ? `<div class="xp-layer xp-flat" style="--i:${poster.layers.length}"><img src="${esc(flatSrc!)}" alt="" draggable="false"></div>`
    : ''

  const html =
    `<div class="xp${pinned() ? '' : ' static'}" style="--n:${poster.layers.length}"><div class="xp-pin">` +
    `<div class="st">${head}<ol class="xp-list" aria-label="${esc(label)}: layers">${list}</ol>${after}</div>` +
    `<div class="xp-scene" aria-hidden="true"><div class="xp-stack">${stack}${flat}</div></div>` +
    `</div></div>`
  return { html, used }
}

/** Steruje wszystkimi plakatami w przewijanym pop-upie `scroller`. */
export function createPosters(scroller: HTMLElement) {
  let raf = 0

  function paint(x: HTMLElement, p: number) {
    const t = p * END
    const stack = x.querySelector<HTMLElement>('.xp-stack')!
    const layers = Array.from(x.querySelectorAll<HTMLElement>('.xp-layer:not(.xp-flat)'))
    const flat = x.querySelector<HTMLElement>('.xp-flat')
    const items = Array.from(x.querySelectorAll<HTMLElement>('.xp-item'))
    const n = layers.length

    const rot = inOut(seg(t, 0, 1.5)) - inOut(seg(t, 9.2, END)) // 0 = płasko, 1 = widok izometryczny
    const e = easeOut(seg(t, 1.5, 3)) - easeIn(seg(t, 8.6, 9.6)) // rozjazd warstw
    const focus = seg(t, 3, 3.4) - seg(t, 8.2, 8.6) // czy podświetlamy warstwy
    const at = (n - 1) * seg(t, 3.2, 8.2) // która warstwa (płynnie)

    stack.style.setProperty('--rx', String(TILT * rot))
    stack.style.setProperty('--rz', String(SPIN * rot))
    stack.style.setProperty('--s', String(1 - (1 - ISO_SCALE) * rot))
    stack.style.setProperty('--e', String(e))
    if (flat) flat.style.opacity = String(clamp01(1 - seg(t, 0.7, 1.5) + seg(t, 9.8, END)))
    // podświetlona warstwa = pełne krycie, sąsiednie przechodzą płynnie, reszta przygaszona
    layers.forEach((l, i) => {
      const w = Math.max(0, 1 - Math.abs(at - i))
      l.style.opacity = String(1 - focus * (1 - DIM) * (1 - w))
    })
    const active = focus > 0.5 ? Math.round(at) : -1
    x.classList.toggle('focusing', active >= 0)
    items.forEach((it, i) => it.classList.toggle('on', i === active))
    layers.forEach((l, i) => l.classList.toggle('on', i === active))
  }

  /** Bez przyklejania (telefon / mniej ruchu): wygląd ustawia sam CSS, więc czyścimy to, co wpisał JS. */
  function setStatic(x: HTMLElement, on: boolean) {
    x.classList.toggle('static', on)
    if (!on) return
    x.classList.remove('focusing')
    x.querySelector<HTMLElement>('.xp-stack')?.removeAttribute('style')
    x.querySelectorAll<HTMLElement>('.xp-layer').forEach((l) => {
      l.style.opacity = ''
      l.classList.remove('on')
    })
    x.querySelectorAll('.xp-item').forEach((it) => it.classList.remove('on'))
  }

  function update() {
    raf = 0
    for (const x of Array.from(scroller.querySelectorAll<HTMLElement>('.xp:not(.static)'))) {
      const pin = x.querySelector<HTMLElement>('.xp-pin')!
      const top = parseFloat(getComputedStyle(pin).top) || 0 // tu przykleja się plakat (pod paskiem u góry)
      const total = x.offsetHeight - pin.offsetHeight // ile przewijania trwa animacja
      const p = total > 0 ? clamp01((top - x.getBoundingClientRect().top) / total) : 0
      paint(x, p)
    }
  }
  const schedule = () => {
    if (!raf) raf = requestAnimationFrame(update)
  }

  scroller.addEventListener('scroll', schedule, { passive: true })
  addEventListener('resize', schedule)
  wide.addEventListener('change', () => {
    scroller.querySelectorAll<HTMLElement>('.xp').forEach((x) => setStatic(x, !pinned()))
    schedule()
  })

  return {
    /** Po wstawieniu nowej treści: proporcje plakatu z obrazka i stan początkowy animacji. */
    init() {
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
