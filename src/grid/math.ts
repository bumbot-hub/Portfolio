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
  slots: number[] // miejsce w bloku (po kolei, rząd po rzędzie) → indeks projektu albo -1 (patrz arrange)
  slotOf: number[] // indeks projektu → jego miejsce w bloku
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
 * Wymiary bloku: możliwie mało pustych miejsc, raczej szerzej niż wyżej. Nieparzysta liczba kolumn
 * ma prawdziwy środek (tam stoi projekt 01), więc parzysta dostaje karę.
 * 6 projektów → 3×2, 7 → 3×3, 8 → 3×3, 12 → 4×3.
 */
export function blockSize(n: number): [number, number] {
  const empty = (c: number) => c * Math.ceil(n / c) - n
  const cost = (c: number) => empty(c) + (c % 2 ? 0 : 1.5)
  const lo = Math.max(1, Math.ceil(Math.sqrt(n)))
  const hi = Math.max(lo, Math.ceil(Math.sqrt(n * 1.6)))
  let cols = lo
  for (let c = lo; c <= hi; c++) if (cost(c) < cost(cols)) cols = c
  cols = Math.min(cols, Math.max(1, n))
  return [cols, Math.ceil(n / cols)]
}

/**
 * Kto gdzie stoi: projekt 01 na miejscu najbliżej środka bloku, kolejne coraz dalej od środka,
 * a puste miejsca (gdy projektów jest mniej niż miejsc) zostają na brzegach.
 * `ratio` = wysokość komórki / szerokość (pozycje liczone w szerokościach komórki).
 */
export function arrange(n: number, cols: number, rows: number, ratio: number) {
  const all = Array.from({ length: cols * rows }, (_, k) => k)
  const pos = all.map((k) => {
    const cx = k % cols
    return [cx + 0.5, (Math.floor(k / cols) + 0.5 - (cx % 2) * 0.5) * ratio] as const
  })
  const xs = pos.map((p) => p[0]), ys = pos.map((p) => p[1])
  const mx = (Math.min(...xs) + Math.max(...xs)) / 2
  const my = (Math.min(...ys) + Math.max(...ys)) / 2
  // odległość od środka (zaokrąglona, żeby remisy rozstrzygała zawsze kolejność miejsc)
  const dist = (k: number) => Math.round(Math.hypot(pos[k]![0] - mx, pos[k]![1] - my) * 1e4)
  const order = [...all].sort((a, b) => dist(a) - dist(b) || a - b)
  const slots = all.map(() => -1)
  const slotOf: number[] = []
  order.slice(0, n).forEach((k, i) => {
    slots[k] = i
    slotOf[i] = k
  })
  return { slots, slotOf }
}

export function cellOf(cx: number, cy: number, l: Layout): Cell {
  const inBlock = cx >= 0 && cx < l.cols && cy >= 0 && cy < l.rows
  return {
    cx,
    cy,
    i: inBlock ? (l.slots[cy * l.cols + cx] ?? -1) : -1,
    x: cx * l.cw + l.cw / 2,
    y: cy * l.ch + l.ch / 2 - shift(cx, l),
  }
}

/** Komórka projektu i. */
export function cellOfProject(i: number, l: Layout): Cell {
  const k = l.slotOf[i] ?? 0
  return cellOf(k % l.cols, Math.floor(k / l.cols), l)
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

/**
 * Punkt świata → punkt ekranu (odwrotność soczewki). Soczewka działa promieniście, więc wystarczy
 * znaleźć promień r na ekranie, dla którego r · lensScale(r²) daje promień w świecie (bisekcja).
 */
export function toScreen(wx: number, wy: number, vw: number, vh: number, cam: Camera): [number, number] {
  const s = 0.5 * Math.min(vw, vh)
  const qx = ((wx - cam.ox) * cam.z) / s
  const qy = (-(wy - cam.oy) * cam.z) / s
  const qr = Math.hypot(qx, qy)
  if (qr < 1e-6) return [vw / 2, vh / 2]
  let lo = 0, hi = qr // lensScale ≥ 1, więc na ekranie promień nie jest większy niż w świecie
  for (let it = 0; it < 24; it++) {
    const mid = (lo + hi) / 2
    if (mid * lensScale(mid * mid, cam.k) < qr) lo = mid
    else hi = mid
  }
  const r = (lo + hi) / 2 / qr
  return [qx * r * s + vw / 2, -qy * r * s + vh / 2]
}

/** Punkt ekranu → punkt świata (to samo, co liczy shader dla piksela). */
export function toWorld(mx: number, my: number, vw: number, vh: number, cam: Camera): [number, number] {
  const s = 0.5 * Math.min(vw, vh)
  const px = (mx - vw / 2) / s
  const py = -(my - vh / 2) / s
  const f = lensScale(px * px + py * py, cam.k)
  return [(px * f * s) / cam.z + cam.ox, (-py * f * s) / cam.z + cam.oy]
}

// ===== Lista na tej samej siatce =====
// Każdy projekt to prostokąt w świecie: w widoku siatki kafel, w widoku listy wiersz.
// Przełączenie widoku płynnie przesuwa każdy prostokąt z jednego miejsca w drugie.

/** Prostokąt w świecie: [lewo, góra, prawo, dół]. */
export type Box = [number, number, number, number]

export interface ListLayout {
  cx: number // środek listy w poziomie (świat)
  top: number // górna krawędź pierwszego wiersza
  w: number // szerokość wiersza
  h: number // wysokość wiersza
}

/** Kafel projektu i (razem z podpisem pod obrazkiem). */
export function tileBox(i: number, l: Layout): Box {
  const c = cellOfProject(i, l)
  const hw = l.cw / 2 - l.gp, hh = l.ch / 2 - l.gp
  return [c.x - hw, c.y - hh, c.x + hw, c.y + hh]
}

/** Wiersz projektu i na liście. */
export const rowBox = (i: number, L: ListLayout): Box => [L.cx - L.w / 2, L.top + i * L.h, L.cx + L.w / 2, L.top + (i + 1) * L.h]

/** Płynny start i koniec (0–1 → 0–1). */
export const easeInOut = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

/** O ile później rusza każdy kolejny projekt przy zmianie widoku (część całego przejścia). */
export const STAGGER = 0.5

/**
 * Ile projekt i jest już wierszem listy (0 = kafel, 1 = wiersz), gdy całe przejście jest w punkcie m.
 * Kolejne projekty ruszają odrobinę później, więc lista „spływa” z góry na dół. Ten sam wzór jest w shaderze.
 */
export function morphOf(m: number, i: number, n: number): number {
  const t = Math.max(0, Math.min(1, m * (1 + STAGGER) - (STAGGER * i) / Math.max(1, n - 1)))
  return easeInOut(t)
}
