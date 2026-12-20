// Hero: obraz na cały ekran zamieniony na znaki ASCII.
//
// 1. Rysujemy obraz źródłowy (hi) na cały ekran.
// 2. Zmniejszamy go do siatki kratek (lo): jeden piksel = jedna kratka ze znakiem.
// 3. Jasność kratki wybiera znak z RAMP. Całość rysujemy raz do `base`, więc obraz stoi w miejscu.
// 4. Pod kursorem kratki się „nagrzewają” (heat): zmieniają znak, dostają kolor ze zdjęcia,
//    lekko się unoszą, a potem stygną.
// 5. Przejście do siatki: każda kratka znika w swoim momencie (dithering macierzą Bayera).

import { easeInOutCubic, reducedMotion as red } from '../lib/motion'
import { GLYPHS } from '../lib/scramble'
import { fonts, token } from '../lib/tokens'
import { paintHeroSource } from './source'

const RAMP = ' .:-=+*#%@' // od najciemniejszego do najjaśniejszego
const CHARS = RAMP + GLYPHS
const BG = '#050506' // tło hero, odrobinę ciemniejsze niż --bg, żeby znaki się odcinały
const GLYPH_DIM = '#5f5f5b' // kolor najciemniejszych znaków
const BAND = 0.16 // jak długo (w postępie fali) rozsypuje się jedna kratka

// Macierz Bayera 8×8: kolejność, w jakiej kratki znikają przy przejściu (klasyczny dithering).
const B8 = [
  0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22,
  3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21,
]

/** Szybki, powtarzalny pseudolosowy numer 0–1 dla kratki i klatki. */
const hash = (a: number, b: number, c: number) => (((a * 73856093) ^ (b * 19349663) ^ (c * 83492791)) >>> 0) % 1000 / 1000

export interface Hero {
  /** Czy hero jest widoczne. Rysujemy tylko wtedy (albo w trakcie przejścia). */
  active: boolean
  readonly cursor: { x: number; y: number; r: number }
  readonly transitioning: boolean
  resize(vw: number, vh: number, dpr: number): void
  setImage(img: HTMLImageElement | null): void
  /** 1 = rozsypanie do siatki, -1 = złożenie z powrotem. Fala startuje z (x, y). */
  transition(dir: 1 | -1, x: number, y: number, done: () => void): void
  frame(now: number): void
}

export function createHero(canvas: HTMLCanvasElement, section: HTMLElement, onEnter: (x?: number, y?: number) => void): Hero {
  const ax = canvas.getContext('2d')!
  const hi = document.createElement('canvas')
  const hx = hi.getContext('2d')!
  const lo = document.createElement('canvas')
  const lx = lo.getContext('2d', { willReadFrequently: true })!
  const base = document.createElement('canvas')
  const bx = base.getContext('2d')!
  const atl = document.createElement('canvas') // atlas znaków: każdy znak rysujemy raz, potem tylko kopiujemy
  const ag = atl.getContext('2d')!

  let vw = 0, vh = 0, D = 1, HC = 10, HR = 18, cols = 0, rows = 0, gw = 0, gh = 0
  let shade = new Uint8Array(0) // indeks znaku z RAMP dla każdej kratki
  let color = new Uint8ClampedArray(0) // kolor kratki na hover (r, g, b)
  let heat = new Float32Array(0) // „temperatura” kratki pod kursorem, 0–1
  let hot = 0, dirty = true, img: HTMLImageElement | null = null
  const mono = fonts().mono
  const cursor = { x: -1, y: -1, r: 120 }
  const tr = { on: false, dir: 1 as 1 | -1, t0: 0, dur: 1100, x: 0, y: 0, p: -1, max: 1, done: () => {} }

  function build() {
    if (!cols) return
    hx.setTransform(Math.min(D, 1.5), 0, 0, Math.min(D, 1.5), 0, 0)
    paintHeroSource(hx, vw, vh, img)
    lx.drawImage(hi, 0, 0, cols, rows)
    const px = lx.getImageData(0, 0, cols, rows).data
    const n = RAMP.length, total = cols * rows
    shade = new Uint8Array(total)
    color = new Uint8ClampedArray(total * 3)
    heat = new Float32Array(total)
    hot = 0
    bx.setTransform(D, 0, 0, D, 0, 0)
    bx.fillStyle = BG
    bx.fillRect(0, 0, vw, vh)
    for (let j = 0; j < total; j++) {
      const i = j * 4, r = px[i], g = px[i + 1], b = px[i + 2]
      const lum = (r * 0.299 + g * 0.587 + b * 0.114) / 255
      const c = j % cols, row = (j - c) / cols
      const gi = Math.max(1, Math.min(n - 1, Math.floor(lum * n * 1.15)))
      shade[j] = gi
      // kolor na hover: odcień ze zdjęcia, rozjaśniony i bardziej nasycony
      const f = (150 + 105 * lum) / Math.max(r, g, b, 8)
      const sr = r * f, sg = g * f, sb = b * f, grey = sr * 0.299 + sg * 0.587 + sb * 0.114
      color[j * 3] = grey + (sr - grey) * 1.5
      color[j * 3 + 1] = grey + (sg - grey) * 1.5
      color[j * 3 + 2] = grey + (sb - grey) * 1.5
      bx.drawImage(atl, gi * gw, (gi < 3 ? 2 : 0) * gh, gw, gh, c * HC, row * HR, HC, HR)
    }
    dirty = true
  }

  function addHeat(x: number, y: number) {
    if (!heat.length) return
    cursor.x = x
    cursor.y = y
    const R = cursor.r
    const c0 = Math.max(0, Math.floor((x - R) / HC)), c1 = Math.min(cols - 1, Math.floor((x + R) / HC))
    const r0 = Math.max(0, Math.floor((y - R) / HR)), r1 = Math.min(rows - 1, Math.floor((y + R) / HR))
    for (let r = r0; r <= r1; r++)
      for (let c = c0; c <= c1; c++) {
        const d = Math.hypot(c * HC + HC / 2 - x, r * HR + HR / 2 - y) / R
        if (d < 1) {
          const u = 1 - d, v = u * u * (3 - 2 * u), j = r * cols + c
          if (v > heat[j]) heat[j] = v
        }
      }
    hot = Math.max(hot, 1)
  }

  function draw(now: number) {
    if (!dirty && !hot && !tr.on) return
    dirty = false
    ax.setTransform(1, 0, 0, 1, 0, 0)
    ax.clearRect(0, 0, canvas.width, canvas.height)
    ax.drawImage(base, 0, 0)
    ax.font = `500 ${HR * 0.8}px ${mono}`
    ax.textAlign = 'center'
    ax.textBaseline = 'middle'

    // 1. Kratki pod kursorem
    const f8 = Math.floor(now / 80), cool = red ? 0.8 : 0.95
    let n = 0
    for (let j = 0; j < heat.length; j++) {
      const h = heat[j]
      if (h < 0.02) {
        heat[j] = 0
        continue
      }
      n++
      heat[j] = h * cool
      const c = j % cols, r = (j - c) / cols, x = c * HC + HC / 2, y = r * HR + HR / 2
      const t = Math.min(1, h * 1.6), b0 = shade[j] < 3 ? 95 : 230
      ax.setTransform(D, 0, 0, D, 0, 0)
      ax.fillStyle = BG
      ax.fillRect(c * HC, r * HR, HC, HR)
      const gi = h > 0.3 ? RAMP.length + Math.floor(hash(c, r, f8) * GLYPHS.length) : shade[j]
      const k = j * 3
      ax.fillStyle = `rgb(${Math.round(b0 + (color[k] - b0) * t)},${Math.round(b0 + (color[k + 1] - b0) * t)},${Math.round(b0 + (color[k + 2] - b0) * t)})`
      const s = 1 + 0.35 * h
      ax.setTransform(D * s, 0, 0, D * s, D * x, D * (y - 4 * h))
      ax.fillText(CHARS[gi] ?? '', 0, 0)
    }
    hot = n

    // 2. Przejście: każda kratka ma próg = odległość od startu fali + macierz Bayera.
    //    Gdy fala do niej dojdzie: tło znika (widać siatkę), znak miga losowym znakiem w kolorze zdjęcia,
    //    potem „chudnie” po rampie (@ → % → # … → .) i znika.
    if (!tr.on) return
    const p = tr.p, f6 = Math.floor(now / 60), cw = HC * D, ch = HR * D, live: number[] = []
    ax.setTransform(1, 0, 0, 1, 0, 0)
    for (let r = 0; r < rows; r++) {
      const y0 = Math.round(r * ch), y1 = Math.round((r + 1) * ch), cy = r * HR + HR / 2
      let run = -1
      for (let c = 0; c <= cols; c++) {
        let e = 0
        if (c < cols) {
          const th = 0.62 * Math.hypot(c * HC + HC / 2 - tr.x, cy - tr.y) / tr.max + 0.36 * (B8[(r & 7) * 8 + (c & 7)] ?? 0) / 64
          e = (p - th) / BAND
          if (e > 0 && e < 1) live.push(c, r, e)
        }
        // kratki „po fali” czyścimy całymi odcinkami, na pełnych pikselach (bez prześwitów)
        if (e > 0) {
          if (run < 0) run = c
        } else if (run >= 0) {
          const x0 = Math.round(run * cw)
          ax.clearRect(x0, y0, Math.round(c * cw) - x0, y1 - y0)
          run = -1
        }
      }
    }
    ax.font = `500 ${HR * 0.8 * D}px ${mono}`
    for (let i = 0; i < live.length; i += 3) {
      const c = live[i], r = live[i + 1], e = live[i + 2], j = r * cols + c, x = c * cw, y = r * ch
      if (e < 0.35) {
        const k = j * 3
        ax.fillStyle = `rgb(${color[k]},${color[k + 1]},${color[k + 2]})`
        ax.fillText(GLYPHS[Math.floor(hash(c, r, f6) * GLYPHS.length)] ?? '', x + cw / 2, y + ch / 2)
      } else {
        const gi = Math.ceil(shade[j] * (1 - (e - 0.35) / 0.65))
        ax.drawImage(atl, gi * gw, (gi < 3 ? 2 : 0) * gh, gw, gh, x, y, cw, ch)
      }
    }
  }

  function step(now: number) {
    const q = Math.min(1, (now - tr.t0) / tr.dur)
    const v = tr.dir > 0 ? easeInOutCubic(q) : 1 - easeInOutCubic(q)
    tr.p = v * (1.01 + BAND) - 0.01
    if (q < 1) return
    tr.on = false
    dirty = true
    tr.done()
  }

  // ===== Zdarzenia =====
  canvas.addEventListener('pointermove', (e) => addHeat(e.clientX, e.clientY))
  let swipeY: number | null = null
  canvas.addEventListener('pointerdown', (e) => {
    swipeY = e.clientY
    addHeat(e.clientX, e.clientY)
  })
  canvas.addEventListener('pointerup', (e) => {
    if (swipeY !== null && swipeY - e.clientY > 50) onEnter(e.clientX, e.clientY)
    swipeY = null
  })
  section.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      if (e.deltaY > 4) onEnter()
    },
    { passive: false },
  )
  // test: przeciągnij zdjęcie na ekran startowy (zostaje tylko w przeglądarce, nigdzie nie jest wysyłane)
  section.addEventListener('dragover', (e) => e.preventDefault())
  section.addEventListener('drop', (e) => {
    e.preventDefault()
    const file = e.dataTransfer?.files[0]
    if (!file || !file.type.startsWith('image/')) return
    const im = new Image()
    im.onload = () => hero.setImage(im)
    im.src = URL.createObjectURL(file)
  })

  const hero: Hero = {
    active: true,
    cursor,
    get transitioning() {
      return tr.on
    },
    resize(w, h, dpr) {
      vw = w
      vh = h
      D = dpr
      canvas.width = Math.round(vw * D)
      canvas.height = Math.round(vh * D)
      base.width = canvas.width
      base.height = canvas.height
      const Dh = Math.min(D, 1.5)
      hi.width = Math.round(vw * Dh)
      hi.height = Math.round(vh * Dh)
      HC = vw < 700 ? 8 : 10
      HR = Math.round(HC * 1.8)
      cols = Math.ceil(vw / HC)
      rows = Math.ceil(vh / HR)
      lo.width = cols
      lo.height = rows
      lx.imageSmoothingQuality = 'high'
      cursor.r = Math.max(80, Math.min(150, Math.min(vw, vh) * 0.15))
      // atlas znaków w 3 kolorach: zwykły, akcent, przygaszony
      const gs = D * 2
      gw = Math.ceil(HC * gs)
      gh = Math.ceil(HR * gs)
      atl.width = gw * CHARS.length
      atl.height = gh * 3
      ag.font = `500 ${Math.round(HR * 0.8 * gs)}px ${mono}`
      ag.textAlign = 'center'
      ag.textBaseline = 'middle'
      ;[token('--ink'), token('--accent'), GLYPH_DIM].forEach((c, row) => {
        ag.fillStyle = c
        for (let i = 0; i < CHARS.length; i++) ag.fillText(CHARS[i] ?? '', i * gw + gw / 2, row * gh + gh / 2)
      })
      build()
    },
    setImage(next) {
      img = next
      build()
    },
    transition(dir, x, y, done) {
      tr.x = x
      tr.y = y
      tr.max = Math.hypot(Math.max(x, vw - x), Math.max(y, vh - y)) || 1
      tr.dir = dir
      tr.t0 = performance.now()
      tr.dur = red ? 1 : dir > 0 ? 1100 : 900
      tr.p = dir > 0 ? -0.01 : 1 + BAND
      tr.done = done
      tr.on = true
    },
    frame(now) {
      if (tr.on) step(now)
      if (hero.active || tr.on) draw(now)
    },
  }
  return hero
}
