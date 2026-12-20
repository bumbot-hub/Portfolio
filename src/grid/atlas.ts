// Atlas: wszystkie okładki z podpisami sklejone w jedną teksturę dla shadera.

import type { Project } from '../data/types'
import { loadImage } from '../lib/dom'
import { fonts, token } from '../lib/tokens'

/** Kafel w atlasie: obrazek 512×600 i 80 px podpisu pod spodem. */
export const TILE = { w: 512, h: 680, img: 600 } as const

export interface Atlas {
  canvas: HTMLCanvasElement
  cols: number // kafli w rzędzie atlasu
  tileW: number // rozmiar kafla w atlasie (mniejszy, gdy projektów jest bardzo dużo)
  tileH: number
  thumbs: string[] // miniatury do Indeksu
}

// WebGL 1 robi mipmapy tylko dla tekstur o bokach 2^n
const pot = (v: number) => 2 ** Math.ceil(Math.log2(Math.max(1, v)))

/** Kolor kafla projektu bez okładki. Odcienie co 137,5° (złoty kąt), więc kolejne projekty mocno się różnią. */
export const tileColor = (i: number): string => `hsl(${Math.round((i * 137.508 + 20) % 360)}, 50%, 55%)`

function drawCover(g: CanvasRenderingContext2D, img: HTMLImageElement, w: number, h: number) {
  const iw = img.naturalWidth || w, ih = img.naturalHeight || h
  const s = Math.max(w / iw, h / ih) // jak object-fit: cover
  const sw = w / s, sh = h / s
  g.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, w, h)
}

export async function buildAtlas(projects: Project[], maxSize: number, onProgress?: (p: number) => void): Promise<Atlas> {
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
  thumb.width = 96
  thumb.height = 112
  const thg = thumb.getContext('2d')!

  const f = fonts(), bg = token('--bg'), ink = token('--ink'), dim = token('--dim')
  ag.fillStyle = bg
  ag.fillRect(0, 0, canvas.width, canvas.height)

  let loaded = 0
  const images = await Promise.all(
    projects.map(async (p) => {
      const img = p.cover ? await loadImage(p.cover) : null
      onProgress?.(++loaded / projects.length)
      return img
    }),
  )

  const thumbs: string[] = []
  projects.forEach((p, i) => {
    tg.fillStyle = bg
    tg.fillRect(0, 0, TILE.w, TILE.h)
    const img = images[i]
    if (img) drawCover(tg, img, TILE.w, TILE.img)
    else {
      tg.fillStyle = tileColor(i)
      tg.fillRect(0, 0, TILE.w, TILE.img)
    }

    // podpis pod obrazkiem
    tg.textAlign = 'left'
    tg.font = `600 28px ${f.sans}`
    tg.fillStyle = ink
    tg.fillText(p.title, 4, TILE.img + 38)
    tg.font = `500 20px ${f.mono}`
    tg.fillStyle = dim
    tg.fillText(p.category, 4, TILE.img + 68)
    tg.textAlign = 'right'
    tg.fillText(String(p.year), TILE.w - 4, TILE.img + 38)

    ag.drawImage(tile, (i % cols) * tileW, Math.floor(i / cols) * tileH, tileW, tileH)

    if (p.cover && img) thumbs.push(p.cover)
    else {
      thg.drawImage(tile, 0, 0, TILE.w, TILE.img, 0, 0, 96, 112)
      thumbs.push(thumb.toDataURL('image/jpeg', 0.8))
    }
  })

  return { canvas, cols, tileW, tileH, thumbs }
}
