// Geometria siatki i soczewki po stronie JS. Musi się zgadzać 1:1 z shaderem w lens.ts,
// bo z tego liczymy, który kafel jest pod kursorem.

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
  mul: [number, number] // mnożniki rozkładu projektów (patrz pickMultipliers)
}

export interface Cell {
  cx: number // kolumna
  cy: number // rząd
  i: number // indeks projektu
  x: number // środek komórki w świecie
  y: number
}

/** Wzór soczewki: im dalej od środka ekranu, tym dalej „sięgamy” w świat. Ten sam jest w shaderze. */
export const lensScale = (r2: number, k: number): number => 1 + k * r2 + 0.35 * k * k * r2 * r2

const mod = (a: number, n: number) => ((a % n) + n) % n

/** Co druga kolumna jest przesunięta o pół kafla (układ jak cegły w murze). */
const shift = (cx: number, l: Layout) => mod(cx, 2) * l.ch * 0.5

export function cellOf(cx: number, cy: number, l: Layout): Cell {
  return {
    cx,
    cy,
    i: mod(cx * l.mul[0] + cy * l.mul[1], l.n),
    x: cx * l.cw + l.cw / 2,
    y: cy * l.ch + l.ch / 2 - shift(cx, l),
  }
}

/** Komórka, w której leży punkt świata. */
export function cellAt(wx: number, wy: number, l: Layout): Cell {
  const cx = Math.floor(wx / l.cw)
  return cellOf(cx, Math.floor((wy + shift(cx, l)) / l.ch), l)
}

/** Punkt ekranu → kafel pod nim (odwrotność tego, co rysuje shader). null = przerwa między kaflami. */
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
  return cellOf(cx, cy, l)
}

/** Najbliższy środka kadru kafel z projektem i. */
export function nearest(i: number, cam: Camera, l: Layout): Cell | null {
  const c0 = Math.floor(cam.ox / l.cw), r0 = Math.floor(cam.oy / l.ch)
  let best: Cell | null = null, bd = Infinity
  for (let cx = c0 - 6; cx <= c0 + 6; cx++)
    for (let cy = r0 - 6; cy <= r0 + 6; cy++) {
      const c = cellOf(cx, cy, l)
      if (c.i !== i) continue
      const d = (c.x - cam.ox) ** 2 + (c.y - cam.oy) ** 2
      if (d < bd) {
        bd = d
        best = c
      }
    }
  return best
}

/**
 * Projekt w komórce = (kolumna·a + rząd·b) mod n. Żeby sąsiednie kafle się nie powtarzały,
 * a i b muszą być względnie pierwsze z liczbą projektów. Dla 12 projektów wychodzi 7 i 5, jak w prototypie.
 */
export function pickMultipliers(n: number): [number, number] {
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
  const ok = [7, 5, 3, 11, 13, 17, 19, 23, 29, 31].filter((m) => gcd(m, n) === 1)
  const a = ok[0] ?? 1
  const b = ok.find((m) => m % n !== a % n) ?? a
  return [a, b]
}
