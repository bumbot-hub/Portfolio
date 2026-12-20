// Geometria siatki i soczewki po stronie JS. Musi się zgadzać 1:1 z shaderem w lens.ts,
// bo z tego liczymy, który kafel jest pod kursorem.
//
// Siatka jest skończona: projekty leżą raz, po kolei, w jednym bloku cols × rows
// (wierszami od lewej górnej). Poza blokiem jest tylko pusta siatka w tle.

export interface Camera {
  ox: number // środek kadru w świecie (px CSS)
  oy: number
  z: number // przybliżenie
  k: number // siła rybiego oka
}

export interface Layout {
  cw: number // szerokość komórki (kafel + margines)
  ch: number // wysokość komórki
  gp: number // margines wokół kafla
  n: number // liczba projektów
  cols: number // wymiary bloku z projektami (patrz blockSize)
  rows: number
}

export interface Cell {
  cx: number // kolumna
  cy: number // rząd
  i: number // indeks projektu albo -1, gdy komórka jest pusta
  x: number // środek komórki w świecie
  y: number
}

/** Wzór soczewki: im dalej od środka ekranu, tym dalej „sięgamy” w świat. Ten sam jest w shaderze. */
export const lensScale = (r2: number, k: number): number => 1 + k * r2 + 0.35 * k * k * r2 * r2

/** Co druga kolumna jest przesunięta o pół kafla w górę (układ jak cegły w murze). */
const shift = (cx: number, l: Layout) => (((cx % 2) + 2) % 2) * l.ch * 0.5

/**
 * Wymiary bloku: możliwie mało pustych miejsc, raczej szerzej niż wyżej.
 * 8 projektów → 4×2, 9 → 3×3, 12 → 4×3.
 */
export function blockSize(n: number): [number, number] {
  const empty = (c: number) => c * Math.ceil(n / c) - n
  const lo = Math.max(1, Math.ceil(Math.sqrt(n)))
  const hi = Math.max(lo, Math.ceil(Math.sqrt(n * 1.6)))
  let cols = lo
  for (let c = lo; c <= hi; c++) if (empty(c) < empty(cols)) cols = c
  cols = Math.min(cols, Math.max(1, n))
  return [cols, Math.ceil(n / cols)]
}

export function cellOf(cx: number, cy: number, l: Layout): Cell {
  const inBlock = cx >= 0 && cx < l.cols && cy >= 0 && cy < l.rows
  const i = cy * l.cols + cx
  return {
    cx,
    cy,
    i: inBlock && i < l.n ? i : -1,
    x: cx * l.cw + l.cw / 2,
    y: cy * l.ch + l.ch / 2 - shift(cx, l),
  }
}

/** Komórka projektu i. */
export const cellOfProject = (i: number, l: Layout): Cell => cellOf(i % l.cols, Math.floor(i / l.cols), l)

/** Projekt najbliższy punktowi świata (do stopki „In frame”). */
export function closest(wx: number, wy: number, l: Layout): Cell {
  let best = cellOfProject(0, l), bd = Infinity
  for (let i = 0; i < l.n; i++) {
    const c = cellOfProject(i, l)
    const d = (c.x - wx) ** 2 + (c.y - wy) ** 2
    if (d < bd) {
      bd = d
      best = c
    }
  }
  return best
}

/** Gdzie może stać środek kadru: od środka pierwszego do środka ostatniego kafla w każdą stronę. */
export function bounds(l: Layout) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
  for (let i = 0; i < l.n; i++) {
    const c = cellOfProject(i, l)
    x0 = Math.min(x0, c.x)
    x1 = Math.max(x1, c.x)
    y0 = Math.min(y0, c.y)
    y1 = Math.max(y1, c.y)
  }
  return { x0, x1, y0, y1 }
}

/** Punkt ekranu → kafel pod nim (odwrotność tego, co rysuje shader). null = przerwa albo pusto. */
export function pick(mx: number, my: number, vw: number, vh: number, cam: Camera, l: Layout): Cell | null {
  const s = 0.5 * Math.min(vw, vh)
  const px = (mx - vw / 2) / s
  const py = -(my - vh / 2) / s
  const f = lensScale(px * px + py * py, cam.k)
  const wx = (px * f * s) / cam.z + cam.ox
  const wy0 = (-py * f * s) / cam.z + cam.oy
  const cx = Math.floor(wx / l.cw)
  const wy = wy0 + shift(cx, l)
  const cy = Math.floor(wy / l.ch)
  const lx = wx - cx * l.cw
  const ly = wy - cy * l.ch
  if (lx < l.gp || lx > l.cw - l.gp || ly < l.gp || ly > l.ch - l.gp) return null
  const c = cellOf(cx, cy, l)
  return c.i < 0 ? null : c
}
