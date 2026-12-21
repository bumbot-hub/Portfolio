// Atlasy: obrazki dla shadera sklejone w tekstury.
// - kafle siatki: okładka z podpisem pod spodem,
// - wiersze listy: miniatura, tytuł i kategoria na przezroczystym tle (lista leży na tej samej siatce,
//   więc przez wiersze widać jej linie).

import type { Project } from '../data/types'
import { loadImage } from '../lib/dom'
import { alpha, fonts, token } from '../lib/tokens'

/** Kafel w atlasie: obrazek 768×432 (16:9) i 120 px podpisu pod spodem. */
export const TILE = { w: 768, h: 552, img: 432 } as const

/**
 * Wiersz listy w atlasie. Szeroki na komputer, wąski (wyższy względem szerokości) na telefon.
 * Miniatura ma te same proporcje co obrazek kafla, więc kafel płynnie „wpada” w miejsce miniatury.
 */
const ROW_WIDE = { w: 1536, h: 192 }
const ROW_NARROW = { w: 768, h: 192 }
const THUMB = [0, 30, 234, 162] as const // [x0, y0, x1, y1] w pikselach wiersza (16:9 jak kafel)
const TEXT_X = 266 // gdzie zaczyna się tekst

export interface Atlas {
  canvas: HTMLCanvasElement
  cols: number // kafli w rzędzie atlasu
  tileW: number // rozmiar kafla w atlasie (mniejszy, gdy projektów jest bardzo dużo)
  tileH: number
  thumbs: string[] // miniatury do listy bez WebGL
  images: (HTMLImageElement | null)[] // okładki (do przerysowania wierszy listy po zmianie szerokości ekranu)
}

export interface Rows {
  canvas: HTMLCanvasElement
  cols: number // wierszy w rzędzie atlasu
  rowW: number // rozmiar wiersza w atlasie
  rowH: number
  ratio: number // wysokość / szerokość wiersza
  thumb: [number, number, number, number] // miniatura jako część wiersza (0–1)
  wide: boolean
}

// WebGL 1 robi mipmapy tylko dla tekstur o bokach 2^n
const pot = (v: number) => 2 ** Math.ceil(Math.log2(Math.max(1, v)))

/** Kolor kafla projektu bez okładki: jeden dla wszystkich, token --tile w style.css. */
export const tileColor = (): string => token('--tile') || '#232326'

/** Obrazek przycięty jak object-fit: cover do prostokąta x, y, w, h. */
function drawCover(g: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const iw = img.naturalWidth || w, ih = img.naturalHeight || h
  const s = Math.max(w / iw, h / ih)
  const sw = w / s, sh = h / s
  g.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, w, h)
}

/** Skraca napis z „…”, żeby zmieścił się w szerokości. */
function fit(g: CanvasRenderingContext2D, text: string, max: number) {
  if (g.measureText(text).width <= max) return text
  let t = text
  while (t.length > 1 && g.measureText(`${t}…`).width > max) t = t.slice(0, -1)
  return `${t.trimEnd()}…`
}

export async function buildAtlas(projects: Project[], maxSize: number): Promise<Atlas> {
  const n = Math.max(1, projects.length)
  const cols = Math.min(4, n)
  const rows = Math.ceil(n / cols)
  const scale = Math.min(1, maxSize / (cols * TILE.w), maxSize / (rows * TILE.h))
  const tileW = Math.floor(TILE.w * scale), tileH = Math.floor(TILE.h * scale)

  const canvas = document.createElement('canvas')
  canvas.width = pot(cols * tileW)
  canvas.height = pot(rows * tileH)
  const ag = canvas.getContext('2d')!
  const tile = document.createElement('canvas')
  tile.width = TILE.w
  tile.height = TILE.h
  const tg = tile.getContext('2d')!
  const thumb = document.createElement('canvas')
  thumb.width = 128
  thumb.height = 72
  const thg = thumb.getContext('2d')!

  const f = fonts(), bg = token('--bg'), ink = token('--ink'), dim = token('--dim')
  ag.fillStyle = bg
  ag.fillRect(0, 0, canvas.width, canvas.height)

  const images = await Promise.all(projects.map((p) => (p.cover ? loadImage(p.cover) : Promise.resolve(null))))

  const thumbs: string[] = []
  projects.forEach((p, i) => {
    tg.fillStyle = bg
    tg.fillRect(0, 0, TILE.w, TILE.h)
    const img = images[i]
    if (img) drawCover(tg, img, 0, 0, TILE.w, TILE.img)
    else {
      tg.fillStyle = tileColor()
      tg.fillRect(0, 0, TILE.w, TILE.img)
    }

    // podpis pod obrazkiem
    tg.textAlign = 'left'
    tg.font = `600 42px ${f.sans}`
    tg.fillStyle = ink
    tg.fillText(p.title, 6, TILE.img + 57)
    tg.font = `500 30px ${f.mono}`
    tg.fillStyle = dim
    tg.fillText(p.category, 6, TILE.img + 102)
    tg.textAlign = 'right'
    tg.fillText(String(p.year), TILE.w - 6, TILE.img + 57)

    ag.drawImage(tile, (i % cols) * tileW, Math.floor(i / cols) * tileH, tileW, tileH)

    if (p.cover && img) thumbs.push(p.cover)
    else {
      thg.drawImage(tile, 0, 0, TILE.w, TILE.img, 0, 0, 128, 72)
      thumbs.push(thumb.toDataURL('image/jpeg', 0.8))
    }
  })

  return { canvas, cols, tileW, tileH, thumbs, images }
}

/** Wiersze listy. `wide`: układ na szeroki ekran (rok osobno po prawej), inaczej wąski (rok przy kategorii). */
export function buildRows(projects: Project[], images: (HTMLImageElement | null)[], wide: boolean, maxSize: number): Rows {
  const R = wide ? ROW_WIDE : ROW_NARROW
  const n = Math.max(1, projects.length)
  const cols = n * R.h > maxSize ? 2 : 1
  const rows = Math.ceil(n / cols)
  const scale = Math.min(1, maxSize / (cols * R.w), maxSize / (rows * R.h))
  const rowW = Math.floor(R.w * scale), rowH = Math.floor(R.h * scale)

  const canvas = document.createElement('canvas')
  canvas.width = pot(cols * rowW)
  canvas.height = pot(rows * rowH)
  const lg = canvas.getContext('2d')!
  const row = document.createElement('canvas')
  row.width = R.w
  row.height = R.h
  const g = row.getContext('2d')!
  const f = fonts(), ink = token('--ink'), dim = token('--dim'), line = alpha('--ink', 0.16)
  const [x0, y0, x1, y1] = THUMB
  const right = R.w - (wide ? 76 : 44) // tekst kończy się przed rokiem / strzałką

  projects.forEach((p, i) => {
    g.clearRect(0, 0, R.w, R.h)
    // cienka linia nad każdym wierszem (i pod ostatnim)
    g.fillStyle = line
    g.fillRect(0, 0, R.w, 2)
    if (i === projects.length - 1) g.fillRect(0, R.h - 2, R.w, 2)

    const img = images[i]
    if (img) drawCover(g, img, x0, y0, x1 - x0, y1 - y0)
    else {
      g.fillStyle = tileColor()
      g.fillRect(x0, y0, x1 - x0, y1 - y0)
    }

    g.textBaseline = 'alphabetic'
    g.textAlign = 'left'
    g.fillStyle = ink
    g.font = `600 ${wide ? 50 : 36}px ${f.sans}`
    g.fillText(fit(g, p.title, right - TEXT_X - (wide ? 120 : 0)), TEXT_X, 88)
    g.fillStyle = dim
    g.font = `400 ${wide ? 28 : 26}px ${f.sans}`
    g.fillText(fit(g, wide ? p.category : `${p.category} · ${p.year}`, right - TEXT_X), TEXT_X, 136)
    g.textAlign = 'right'
    if (wide) {
      g.font = `500 26px ${f.mono}`
      g.fillText(String(p.year), right, 86)
    }
    g.font = `500 36px ${f.sans}`
    g.fillText('→', R.w - 4, 88)

    lg.drawImage(row, (i % cols) * rowW, Math.floor(i / cols) * rowH, rowW, rowH)
  })

  return {
    canvas,
    cols,
    rowW,
    rowH,
    ratio: R.h / R.w,
    thumb: [x0 / R.w, y0 / R.h, x1 / R.w, y1 / R.h],
    wide,
  }
}
