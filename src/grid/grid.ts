// Sterowanie siatką: kamera, kółko myszy, przeciąganie z inercją, wybór projektu i przelot do niego.
// Siatka zajmuje cały ekran pod paskiem. Kółko i przeciąganie przesuwają kamerę po projektach,
// a „przepchnięcie” za górny albo dolny brzeg prosi stronę o sąsiednią sekcję (hero albo About).
// Ta sama scena pokazuje też listę: każdy projekt to prostokąt, który przy zmianie widoku przelatuje
// z miejsca kafla w miejsce wiersza.
// Hero i About leżą w tym samym świecie, nad projektami i pod nimi (Zone): przejście to przejazd kamery (travel).

import type { Project } from '../data/types'
import { reducedMotion as red } from '../lib/motion'
import { rgb01, token } from '../lib/tokens'
import { isLight } from '../ui/theme'
import { TILE, type Atlas, type Rows } from './atlas'
import { createRenderer } from './lens'
import { arrange, blockSize, bounds, easeInOut, lensScale, morphOf, rowBox, tileBox, toScreen, toWorld, type Box, type Camera, type Layout, type ListLayout } from './math'

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

/** Treść warstwy (hero albo About z Contact) narysowana na płasko; prostokąty w px okna, przed przewinięciem. */
export interface Picture {
  canvas: HTMLCanvasElement
  box: Rect
  head: Rect | null // zdanie, nad którym działa lupa
  ball: number // promień lupy (px)
}

export type View = 'grid' | 'list'
/** Gdzie jest kamera: na pustej siatce nad projektami, na projektach albo pod nimi. */
export type Zone = 'hero' | 'work' | 'rest'

export interface GridEvents {
  open(i: number): void // kliknięto projekt: pokaż go
  close(): void // przeciągnięcie albo klik w tło zamyka projekt
  hover(i: number | null, x: number, y: number): void // x, y: kursor w oknie
  interact(): void // użytkownik ruszył siatkę (chowamy podpowiedź)
  /** Ktoś przepchnął kamerę za górny (-1) albo dolny (1) brzeg: pora na sąsiednią sekcję. */
  exit(dir: -1 | 1): void
  /** Jak mocno pcha za brzeg (0–1), do podpowiedzi „↑ Home” / „↓ About”. */
  pull(dir: -1 | 1, p: number): void
  /** Klatka przejazdu: o ile px ekranu treść hero i About jest teraz od swojego miejsca (jedzie razem ze światem). */
  travel(hero: number, rest: number): void
}

export interface Grid {
  readonly cam: Camera
  /** Rysuj siatkę (wyłączone, gdy jej nie widać: zasłania ją hero, About albo pop-up). */
  visible: boolean
  readonly view: View
  /** Rozmiar kadru (px CSS) i gęstość pikseli. */
  resize(w: number, h: number, dpr: number): void
  /** Gdzie kadr jest w oknie. */
  place(left: number, top: number): void
  /** Nowy atlas wierszy listy (po zmianie szerokości ekranu). */
  setRows(rows: Rows): void
  /** Kolory z tokenów i nowe atlasy (po zmianie motywu). */
  setTheme(atlas: Atlas, rows: Rows): void
  /** Klatka animacji. Zwraca true, jeśli coś narysowała. */
  frame(now: number): boolean
  /** Siatka albo lista. instant: bez animacji. */
  setView(v: View, instant?: boolean): void
  /** Kółko myszy / gest na touchpadzie. */
  wheel(e: WheelEvent): void
  /** Przejazd do innej strefy (instant: skok). Do projektów z hero wjeżdża na projekt 01, a z About od dołu. */
  travel(to: Zone, instant?: boolean): Promise<void>
  /** About przewinięte o tyle px: siatka w tle przesuwa się razem z tekstem. */
  scroll(top: number): void
  /** Treść hero albo About, która ma się wyginać razem z siatką. */
  setPage(id: 'hero' | 'rest', p: Picture): void
  /** Gdzie w oknie wypada teraz, po wygięciu i przewinięciu, prostokąt z tej treści. */
  pageRect(id: 'hero' | 'rest', r: Rect): Rect
  /** „Gumowy” odjazd treści About w dół (px), gdy ktoś pcha za górny brzeg. */
  tug(px: number): void
  /** Hero zasłania siatkę: kamera odjeżdża i mocno się wygina (instant: od razu). */
  hold(instant?: boolean): void
  /** Wejście z hero: kamera wraca do zwykłego widoku (instant: od razu). */
  release(instant?: boolean): void
  /** Wejście od dołu (z About): kamera staje przy dolnym brzegu. */
  arrive(dir: -1 | 1): void
  /** Czy kamera stoi przy górnym (-1) albo dolnym (1) brzegu. */
  atEdge(dir: -1 | 1): boolean
  open(i: number): void
  /** Ustaw kamerę na projekcie i (bez otwierania). fly: kamera dolatuje płynnie zamiast skoku. */
  focusOn(i: number, fly?: boolean): void
  /** Otwórz projekt najbliżej środka kadru (Enter na siatce). */
  openCenter(): void
  /** Gdzie w oknie jest teraz obrazek projektu i (z tego „wyrasta” pop-up). */
  imageRect(i: number): Rect
  unzoom(): void
  nudge(dx: number, dy: number): void
}

const BASE_LENS = 0.8 // siła soczewki siatki w spoczynku
const LIST_LENS = 0.1 // soczewka listy: dużo łagodniejsza, tytuły mają się dać szybko przeczytać
const REST_LENS = 0.24 // soczewka pod About i Contact: łagodniejsza, żeby tekst dobrze się czytało
const HERO_BEND = 0.46 // jak mocno wygięty jest tekst hero w spoczynku (przy najdalszym rogu; 0 = płasko)
const REST_BEND = 0.3 // to samo dla About i Contact: słabiej, bo tam jest więcej drobnego tekstu
const HERO_PULL = 0.6 // jaka część soczewki siatki wciąga tekst, gdy odjeżdża
const HERO_LAG = 0.6 // najwyżej tyle: tekst hero odjeżdża wolniej niż siatka: mija się z wjeżdżającymi projektami, zamiast zostawić pusty ekran
const BALL_ZOOM = 1.32 // powiększenie w lupie pod kursorem
const TRIP_MS = 1200 // przejazd kamery do sąsiedniej strefy (hero ↔ About przez wszystkie projekty: dłużej)
const TRIP_BEND = 0.25 // o ile mocniej soczewka wygina się w połowie przejazdu
const START = { z: 0.5, k: 2.6 } // kamera pod hero: oddalona i mocno wygięta
const GAP = 0.06 // margines wokół kafla, jako część szerokości komórki (ten sam jest w shaderze)
const CELL_RATIO = ((1 - 2 * GAP) * TILE.h) / TILE.w + 2 * GAP // wysokość komórki / szerokość
const MORPH_MS = 800 // przejście siatka ↔ lista
const PUSH = 260 // ile kółka (px) za brzegiem, żeby przejść do sąsiedniej sekcji
const PULL = 96 // ile przeciągnięcia (px ekranu) za brzegiem, żeby przejść do sąsiedniej sekcji
const LIST_TOP = 84, LIST_BOTTOM = 56 // lista: wolne miejsce u góry (nagłówek Work) i u dołu kadru, px ekranu

/** Przejazd: miękki start, od razu nabiera prędkości, długo i łagodnie hamuje. */
const glide = (t: number) => 1 - (1 - t ** 1.35) ** 3.2
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

export function createGrid(canvas: HTMLCanvasElement, gl: WebGLRenderingContext, projects: Project[], atlas: Atlas, rows: Rows, on: GridEvents): Grid {
  const n = projects.length
  const [cols, blockRows] = blockSize(n)
  const { slots, slotOf } = arrange(n, cols, blockRows, CELL_RATIO) // projekt 01 na środku, reszta wokół
  const layout: Layout = { cw: 300, ch: 300 * CELL_RATIO, gp: 300 * GAP, n, cols, rows: blockRows, slots, slotOf }
  const list: ListLayout = { cx: 0, top: 0, w: 900, h: 900 * rows.ratio }
  let edge = bounds(layout) // dokąd może dojechać środek kadru w siatce (przeliczane przy zmianie rozmiaru)
  let listEdge = { ...edge } // to samo dla listy
  const cam: Camera = red ? { ox: 0, oy: 0, z: 1, k: BASE_LENS } : { ox: 0, oy: 0, ...START }
  const palette = () => ({ bg: rgb01(token('--bg')), accent: rgb01(token('--accent')), ink: rgb01(token('--ink')), light: isLight() })
  const renderer = createRenderer(gl, atlas, rows, n, palette())
  let thumb = rows.thumb, rowRatio = rows.ratio
  const rects = new Float32Array(4 * n) // prostokąty projektów w tej klatce (dla shadera i trafień kursorem)

  // stan ruchu
  const s = {
    tox: 0, toy: 0, tz: 1, vx: 0, vy: 0, fly: false, qx: 0, qy: 0, // cel przelotu, inercja, kółko do „dojechania”
    drag: false, moved: 0, lx: 0, ly: 0, lt: 0, mx: -1, my: -1, touch: false,
    hov: -1, hc: -1, ha: 0, // projekt pod kursorem, podświetlony projekt, siła podświetlenia
    open: -1, t: 0, last: '', force: true, hold: !red,
    view: 'grid' as View, m: 0, mt: 0, // widok i przejście między widokami (0 = siatka, 1 = lista)
    push: 0, pushDir: 0 as -1 | 0 | 1, wheelT: 0, pulling: 0 as -1 | 0 | 1,
  }
  let zone: Zone = 'work'
  let scrolled = 0 // przewinięcie About (px)
  let trip: { from: Camera; to: Camera; t0: number; ms: number; done: () => void } | null = null
  let vw = 0, vh = 0, dpr = 1, left = 0, top = 0, sized = false, first = 0, visible = false

  /** Soczewka listy; na wąskim, wysokim ekranie jeszcze słabsza (tam soczewka liczy się od krótszego boku). */
  const listLens = () => LIST_LENS * Math.min(1, vw / Math.max(1, vh)) ** 2
  /** Granice kamery dla widoku, do którego zmierzamy. */
  const edges = () => (s.mt > 0.5 ? listEdge : edge)

  /** Ruch kamery o d: za brzegiem coraz ciężej (jak guma), z powrotem normalnie. */
  function resist(pos: number, d: number, lo: number, hi: number) {
    const over = pos < lo ? lo - pos : pos > hi ? pos - hi : 0
    const outward = (pos <= lo && d < 0) || (pos >= hi && d > 0)
    return outward ? (d * 0.5) / (1 + over / (layout.cw * 0.6)) : d
  }

  /** Układ listy i granice kamery (po zmianie rozmiaru kadru albo atlasu wierszy). */
  function layoutList() {
    const side = Math.max(16, vw * 0.03)
    list.w = clamp((vw - 2 * side) * 1.04, 280, 1120)
    list.h = list.w * rowRatio
    const c = tileBox(0, layout)
    list.cx = (c[0] + c[2]) / 2
    list.top = (c[1] + c[3]) / 2 - list.h / 2 // pierwszy wiersz tam, gdzie kafel projektu 01
    // ile świata widać od środka do górnej / dolnej krawędzi (przez soczewkę listy)
    const sc = 0.5 * Math.min(vw, vh), k = listLens()
    const reach = (px: number) => {
      const p = Math.max(0, px) / sc
      return p * lensScale(p * p, k) * sc
    }
    const bottom = list.top + n * list.h
    let y0 = list.top + reach(vh / 2 - LIST_TOP), y1 = bottom - reach(vh / 2 - LIST_BOTTOM)
    if (y0 > y1) y0 = y1 = (y0 + y1) / 2 // cała lista mieści się na ekranie
    listEdge = { x0: list.cx, x1: list.cx, y0, y1 }
  }

  // treść hero i About: soczewka w spoczynku (k), skala (c, żeby brzegi tekstu zostały na marginesach strony) i lupa
  const pages: Partial<Record<'hero' | 'rest', { pic: Picture; k: number; c: number }>> = {}
  let tug = 0, tugTo = 0
  const ball = { x: 0, y: 0, on: 0 }
  function fitPage(id: 'hero' | 'rest', pic: Picture) {
    if (!sized) return
    const cx = left + vw / 2, cy = top + vh / 2, sc = 0.5 * Math.min(vw, vh)
    const { box, head } = pic
    const farX = Math.max((box.x - cx) ** 2, (box.x + box.w - cx) ** 2)
    // About się przewija, więc liczy się cały kadr, a nie całe pole tekstu
    const farY = id === 'rest' ? (vh / 2) ** 2 : Math.max((box.y - cy) ** 2, (box.y + box.h - cy) ** 2)
    // na szerokim ekranie tekst leży daleko od środka, więc wyginamy go słabiej (inaczej boki robią się za małe)
    const wide = clamp(0.3 + (0.6 * vh) / vw, 0, 1)
    const k = Math.min(BASE_LENS, ((id === 'rest' ? REST_BEND : HERO_BEND) * wide) / Math.max((farX + farY) / sc ** 2, 0.2))
    const c = head
      ? lensScale(((head.x - cx) ** 2 + (head.y + head.h / 2 - cy) ** 2) / sc ** 2, k)
      : Math.min(lensScale(farX / sc ** 2, k), lensScale((vh / 2 / sc) ** 2, k)) // nic nie może wyjść ani za bok, ani za dół
    pages[id] = { pic, k, c }
    renderer.setPage(id, pic.canvas, [box.x - cx, box.y - cy, box.w, box.h])
    s.force = true
  }
  /** O ile px treść odjechała od swojego miejsca (przewinięcie About też się liczy). */
  const gone = (id: 'hero' | 'rest') => (cam.oy - zoneY(id) + (id === 'rest' ? scrolled : 0)) * cam.z
  /** Którą treść widać w tej klatce i przez jaką soczewkę. Im dalej odjechała, tym mocniej wciąga ją soczewka siatki. */
  function pageLens(): { page: 'hero' | 'rest'; pageLens: [number, number, number, number] } {
    const away = { hero: Math.abs(cam.oy - zoneY('hero')), rest: Math.abs(cam.oy - zoneY('rest')) }
    const lag = leave().lag
    const page = away.hero * lag < away.rest ? 'hero' : 'rest'
    const p = pages[page], far = away[page] * cam.z * (page === 'hero' ? lag : 1)
    if (!p || (zone !== page && !trip) || far > vh * 1.6) return { page, pageLens: [0, 1, 0, 0] }
    const u = trip ? clamp(far / (vh * 0.8), 0, 1) : 0
    return { page, pageLens: [p.k + (Math.max(p.k, cam.k * HERO_PULL) - p.k) * u * u, p.c, gone(page) * (page === 'hero' ? lag : 1) * p.c, 1] }
  }
  /** Lupa pod kursorem: dogania kursor, włącza się tylko nad zdaniem w hero. */
  function moveBall(dt: number): [number, number, number, number] {
    const pic = pages.hero?.pic
    if (!pic?.head || red || zone !== 'hero') return [0, 0, 0, 0]
    const h = grid.pageRect('hero', pic.head), pad = pic.ball * 0.6
    const want = !trip && !s.touch && s.mx > h.x - pad && s.mx < h.x + h.w + pad && s.my > h.y - pad && s.my < h.y + h.h + pad ? 1 : 0
    const a = 1 - Math.pow(0.78, dt)
    if (ball.on < 0.02) {
      ball.x = s.mx
      ball.y = s.my
    }
    ball.x += (s.mx - ball.x) * a
    ball.y += (s.my - ball.y) * a
    ball.on += (want - ball.on) * (1 - Math.pow(0.84, dt))
    if (Math.abs(want - ball.on) < 0.002) ball.on = want
    if (!ball.on) return [0, 0, 0, 0]
    const sc = 0.5 * Math.min(vw, vh), e = 1 - (1 - ball.on) ** 3
    return [(ball.x - left - vw / 2) / sc, -(ball.y - top - vh / 2) / sc, (pic.ball * e) / sc, (1 - 1 / BALL_ZOOM) * e]
  }

  /**
   * Wysokość kamery w strefie nad projektami i pod nimi: tuż za miejscem, w którym projekty znikają z kadru,
   * żeby po ruszeniu wjeżdżały od razu, bez pustej drogi.
   */
  function zoneY(z: 'hero' | 'rest') {
    const isList = s.view === 'list'
    // w bok: w hero pilnujemy tylko środkowej kolumny (boczne mogą już lekko wystawać z dołu),
    // a pod About kamera może stać przy brzegu bloku, więc liczymy całą szerokość
    const span = isList ? list.w : edge.x1 - edge.x0 + layout.cw
    if (z === 'hero') return (isList ? list.top : edge.y0 - layout.ch / 2) - leave().dist
    return (isList ? list.top + n * list.h : edge.y1 + layout.ch / 2) + reach(REST_LENS, isList ? span / 2 : span) + scrolled
  }
  /**
   * Odjazd z hero: jak daleko od projektów stoi kamera (dist) i jaką częścią jej ruchu odjeżdża tekst (lag).
   * Gdy przycisk (dół treści) jest w połowie ekranu, projekty właśnie zaczynają być widoczne u dołu.
   * W pionie soczewka zgniata sam dół kadru, więc „widoczne” znaczy tam wyżej niż przy samej krawędzi.
   */
  function leave() {
    const b = pages.hero?.pic.box, k = BASE_LENS + TRIP_BEND, half = layout.cw / 2
    const seen = reach(k, half, vh > vw ? 0.8 : 0.97)
    const btn = b ? Math.max(0, b.y + b.h - 32 - top - vh / 2) : 0
    const way = Math.max(btn / HERO_LAG, reach(k, half) - seen)
    return { dist: seen + way, lag: btn ? btn / way : HERO_LAG }
  }
  /** Jak daleko w świat (px) sięga dolna albo górna krawędź kadru (part < 1: bliżej środka) nad pasem o połowie szerokości half. */
  function reach(k: number, half: number, part = 1) {
    const sc = 0.5 * Math.min(vw, vh), y = (part * vh) / 2 / sc
    let far = 0
    for (let q = 0; q <= 20; q++) {
      const x = ((q / 20) * vw) / 2 / sc, f = lensScale(x * x + y * y, k)
      if (q && x * f * sc > half) break
      far = y * f * sc
    }
    return far + 24
  }
  /** Gdzie kamera ma stanąć w strefie. */
  function spot(z: Zone, from: Zone): Camera {
    if (z !== 'work') return { ox: aim(0, s.view)[0], oy: zoneY(z), z: 1, k: z === 'hero' ? BASE_LENS : REST_LENS }
    const e = edges(), k = s.view === 'list' ? listLens() : BASE_LENS
    // siatka: z obu stron na środkowy projekt; lista: z About na jej koniec, żeby nie przelatywać wszystkich wierszy
    if (from === 'rest' && s.view === 'list') return { ox: clamp(cam.ox, e.x0, e.x1), oy: e.y1, z: 1, k }
    const [ox, oy] = aim(0, s.view)
    return { ox, oy, z: 1, k }
  }
  function land(c: Camera) {
    Object.assign(cam, c)
    s.tox = cam.ox
    s.toy = cam.oy
    s.tz = 1
    s.fly = false
    s.force = true
    const done = trip?.done
    trip = null
    done?.()
  }
  /** Klatka przejazdu: ruch w górę albo w dół świata, w połowie drogi soczewka na chwilę się napina. */
  function ride(now: number) {
    if (!trip) return
    const { from, to } = trip
    const t = clamp((now - trip.t0) / trip.ms, 0, 1), p = glide(t)
    cam.ox = from.ox + (to.ox - from.ox) * p
    cam.oy = from.oy + (to.oy - from.oy) * p
    cam.z = from.z + (to.z - from.z) * p
    cam.k = from.k + (to.k - from.k) * p + TRIP_BEND * Math.sin(Math.PI * p)
    on.travel((zoneY('hero') - cam.oy) * cam.z, (zoneY('rest') - cam.oy) * cam.z)
    if (t >= 1) land(to)
  }

  /** Prostokąt projektu i w docelowym widoku. */
  const target = (i: number, v: View): Box => (v === 'list' ? rowBox(i, list) : tileBox(i, layout))
  /** Gdzie ma stanąć kamera, żeby projekt i był na środku (w liście: najbliżej środka, jak pozwalają granice). */
  function aim(i: number, v: View): [number, number] {
    const b = target(i, v)
    if (v === 'grid') return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]
    return [list.cx, clamp((b[1] + b[3]) / 2, listEdge.y0, listEdge.y1)]
  }

  /** Prostokąty wszystkich projektów w tej klatce: między kaflem a wierszem, z podświetleniem pod kursorem. */
  function boxes() {
    for (let i = 0; i < n; i++) {
      const a = tileBox(i, layout), b = rowBox(i, list), m = morphOf(s.m, i, n)
      let x0 = a[0] + (b[0] - a[0]) * m, y0 = a[1] + (b[1] - a[1]) * m
      let x1 = a[2] + (b[2] - a[2]) * m, y1 = a[3] + (b[3] - a[3]) * m
      if (i === s.hc && s.ha > 0) {
        // podświetlony projekt lekko rośnie: kafel o 4%, wiersz ledwo
        const g = (s.ha * (0.04 * (1 - m) + 0.012 * m)) / 2
        const w = x1 - x0, h = y1 - y0
        x0 -= w * g
        x1 += w * g
        y0 -= h * g
        y1 += h * g
      }
      rects[4 * i] = x0
      rects[4 * i + 1] = y0
      rects[4 * i + 2] = x1
      rects[4 * i + 3] = y1
    }
  }

  /** Projekt pod punktem ekranu (px względem kadru) albo -1. Przy nakładaniu wygrywa późniejszy, jak w shaderze. */
  function pick(x: number, y: number) {
    const [wx, wy] = toWorld(x, y, vw, vh, cam)
    let hit = -1
    for (let i = 0; i < n; i++) {
      if (wx >= rects[4 * i]! && wx < rects[4 * i + 2]! && wy >= rects[4 * i + 1]! && wy < rects[4 * i + 3]!) hit = i
    }
    return hit
  }

  /** Projekt najbliżej środka kadru. */
  function nearest() {
    let best = 0, bd = Infinity
    for (let i = 0; i < n; i++) {
      const cx = (rects[4 * i]! + rects[4 * i + 2]!) / 2, cy = (rects[4 * i + 1]! + rects[4 * i + 3]!) / 2
      const d = (cx - cam.ox) ** 2 + (cy - cam.oy) ** 2
      if (d < bd) {
        bd = d
        best = i
      }
    }
    return best
  }

  function openIdx(i: number) {
    s.open = i
    s.hov = i
    if (s.hc !== i) s.ha = 0
    s.hc = i
    const [x, y] = aim(i, s.view)
    if (s.view === 'grid') {
      // kafel leci na środek kadru i się przybliża (za pop-upem projektu, który z niego wyrasta)
      const tw = layout.cw - 2 * layout.gp, th = layout.ch - 2 * layout.gp
      s.tz = Math.min((vh * 0.6) / th, (vw * 0.6) / tw)
    } else s.tz = 1
    s.tox = x
    s.toy = y
    s.fly = true
    s.vx = s.vy = s.qx = s.qy = 0
    on.open(i)
    on.interact()
  }

  /** Pokaż/schowaj podpowiedź „przepchnij dalej” (dir 0 = żadna). */
  function pull(dir: -1 | 0 | 1, p: number) {
    if (s.pulling && s.pulling !== dir) on.pull(s.pulling, 0)
    s.pulling = p > 0 ? dir : 0
    if (dir) on.pull(dir, Math.min(1, p))
  }

  /** O ile (px ekranu) kamera jest za górnym (-1) albo dolnym (1) brzegiem. */
  function over(): [-1 | 0 | 1, number] {
    const e = edges()
    if (cam.oy < e.y0) return [-1, (e.y0 - cam.oy) * cam.z]
    if (cam.oy > e.y1) return [1, (cam.oy - e.y1) * cam.z]
    return [0, 0]
  }

  // ===== Wskaźnik (mysz, dotyk, rysik) =====
  canvas.addEventListener('pointerdown', (e) => {
    if (!visible || s.hold || trip || zone !== 'work') return
    s.touch = e.pointerType !== 'mouse'
    try {
      canvas.setPointerCapture(e.pointerId)
    } catch {
      /* niektóre przeglądarki odmawiają, nic się nie dzieje */
    }
    s.drag = true
    s.fly = false
    s.moved = 0
    s.lx = e.clientX
    s.ly = e.clientY
    s.lt = performance.now()
    s.vx = s.vy = s.qx = s.qy = 0
    canvas.classList.add('drag')
  })
  addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'mouse') {
        s.mx = e.clientX
        s.my = e.clientY
        s.touch = false
      }
      if (!s.drag) return
      const dx = e.clientX - s.lx, dy = e.clientY - s.ly
      s.lx = e.clientX
      s.ly = e.clientY
      s.lt = performance.now()
      s.moved += Math.abs(dx) + Math.abs(dy)
      if (s.moved > 6) {
        if (s.open >= 0) on.close()
        on.interact()
      }
      const e2 = edges()
      const mx = s.view === 'list' ? 0 : resist(cam.ox, -dx / cam.z, e2.x0, e2.x1) // lista jeździ tylko w górę i w dół
      const my = resist(cam.oy, -dy / cam.z, e2.y0, e2.y1)
      cam.ox += mx
      cam.oy += my
      s.vx = s.vx * 0.5 + mx * 0.5
      s.vy = s.vy * 0.5 + my * 0.5
      const [dir, px] = over()
      pull(dir, px / PULL)
    },
    { passive: true },
  )
  const end = () => {
    s.drag = false
    canvas.classList.remove('drag')
    pull(0, 0)
  }
  addEventListener('pointerup', (e) => {
    if (!s.drag) return
    // przeciągnięte daleko za brzeg: sąsiednia sekcja
    const [dir, px] = over()
    end()
    if (dir && px > PULL) {
      s.vx = s.vy = 0
      on.exit(dir)
      return
    }
    if (performance.now() - s.lt > 90) s.vx = s.vy = 0 // przytrzymane przed puszczeniem: bez rzutu
    if (s.moved >= 6 || e.target !== canvas) return
    s.vx = s.vy = 0
    const h = pick(e.clientX - left, e.clientY - top)
    if (h >= 0) {
      if (s.open === h) on.close()
      else openIdx(h)
    } else if (s.open >= 0) on.close()
  })
  addEventListener('pointercancel', () => {
    if (s.drag) end()
  })
  canvas.addEventListener('pointerleave', () => {
    if (!s.drag) s.mx = -1
  })

  const grid: Grid = {
    cam,
    get visible() {
      return visible
    },
    set visible(v) {
      if (v && !visible) s.force = true
      visible = v
    },
    get view() {
      return s.view
    },

    resize(w, h, d) {
      if (w < 1 || h < 1) return
      vw = w
      vh = h
      dpr = d
      canvas.width = Math.round(vw * dpr)
      canvas.height = Math.round(vh * dpr)
      const was = layout.cw, wasList = { ...list }
      layout.cw = Math.max(260, Math.min(540, Math.min(vw, vh) * 0.62)) // kafle 16:9: szersze niż wysokie
      layout.gp = layout.cw * GAP
      layout.ch = layout.cw * CELL_RATIO
      renderer.resize(canvas.width, canvas.height)
      edge = bounds(layout)
      layoutList()
      s.force = true
      if (!sized) {
        sized = true
        grid.focusOn(first) // start: projekt 01 (stoi na środku bloku) na środku kadru
      } else if (s.view === 'grid' && was !== layout.cw) {
        // komórki zmieniły rozmiar: kamera zostaje w tym samym miejscu siatki
        const k = layout.cw / was
        cam.ox *= k
        cam.oy *= k
        s.tox *= k
        s.toy *= k
      } else if (s.view === 'list') {
        // lista: ten sam wiersz zostaje na tej samej wysokości
        const k = list.h / wasList.h
        cam.ox = s.tox = list.cx
        cam.oy = list.top + (cam.oy - wasList.top) * k
        s.toy = list.top + (s.toy - wasList.top) * k
      }
      if (trip) land({ ...trip.to, oy: zone === 'work' ? cam.oy : zoneY(zone) })
      else if (zone !== 'work') land(spot(zone, zone))
    },

    place(l, t) {
      left = l
      top = t
    },

    setTheme(a, r) {
      renderer.setTheme(a, palette())
      renderer.setRows(r)
      s.force = true
    },
    setRows(r) {
      renderer.setRows(r)
      thumb = r.thumb
      const was = { ...list }
      rowRatio = r.ratio
      layoutList()
      if (s.view === 'list') cam.oy = list.top + (cam.oy - was.top) * (list.h / was.h)
      s.force = true
    },

    frame(now) {
      const dt = Math.min(50, now - (s.t || now)) / 16.67
      s.t = now
      const e = edges()
      const still = !trip && zone === 'work' // kamerą steruje użytkownik
      ride(now)
      if (zone === 'rest' && !trip) {
        tug += (tugTo - tug) * (red ? 1 : 1 - Math.pow(0.8, dt))
        if (Math.abs(tugTo - tug) < 0.05) tug = tugTo
        cam.oy = zoneY('rest') - tug
      } else tug = tugTo = 0

      // przejście siatka ↔ lista
      if (s.m !== s.mt) {
        const step = red ? 1 : (dt * 16.67) / MORPH_MS
        s.m = s.mt > s.m ? Math.min(s.mt, s.m + step) : Math.max(s.mt, s.m - step)
      }
      // kółko: przesunięcie „dojeżdża” płynnie w kilku klatkach
      if (Math.abs(s.qx) + Math.abs(s.qy) > 0.05) {
        const a = red ? 1 : 1 - Math.pow(0.7, dt)
        const tx = s.qx * a, ty = s.qy * a
        s.qx -= tx
        s.qy -= ty
        cam.ox += resist(cam.ox, tx, e.x0, e.x1)
        cam.oy += resist(cam.oy, ty, e.y0, e.y1)
      } else s.qx = s.qy = 0
      // inercja po puszczeniu
      if (!s.drag && !s.fly) {
        cam.ox += s.vx * dt
        cam.oy += s.vy * dt
        const damp = Math.pow(red ? 0.5 : 0.92, dt)
        s.vx *= damp
        s.vy *= damp
        if (Math.abs(s.vx) + Math.abs(s.vy) < 0.01) s.vx = s.vy = 0
      }
      // brzegi: kamera za nimi wraca do prac (nie w trakcie kręcenia kółkiem, przelotu ani przy otwartym projekcie)
      const wheeling = now - s.wheelT < 140 || s.qx !== 0 || s.qy !== 0
      if (still && !s.drag && !s.fly && !wheeling && s.open < 0) {
        const tx = clamp(cam.ox, e.x0, e.x1), ty = clamp(cam.oy, e.y0, e.y1)
        const pull2 = red ? 1 : 1 - Math.pow(1 - 0.12, dt), brake = Math.pow(0.7, dt)
        if (Math.abs(tx - cam.ox) > 0.01) {
          cam.ox += (tx - cam.ox) * pull2
          s.vx *= brake
        } else cam.ox = tx
        if (Math.abs(ty - cam.oy) > 0.01) {
          cam.oy += (ty - cam.oy) * pull2
          s.vy *= brake
        } else cam.oy = ty
      }
      // kółko przestało pchać za brzeg: podpowiedź gaśnie
      if (s.pushDir && now - s.wheelT > 260) {
        s.push = 0
        s.pushDir = 0
        if (!s.drag) pull(0, 0)
      }
      // przelot do celu (otwarcie projektu, zmiana widoku)
      if (s.fly) {
        const a = red ? 1 : 1 - Math.pow(1 - 0.085, dt)
        cam.ox += (s.tox - cam.ox) * a
        cam.oy += (s.toy - cam.oy) * a
        if (Math.abs(s.tox - cam.ox) + Math.abs(s.toy - cam.oy) < 0.2) s.fly = false
      }
      const zt = s.hold ? START.z : s.tz
      cam.z += (zt - cam.z) * (red ? 1 : 1 - Math.pow(1 - 0.07, dt))
      if (Math.abs(zt - cam.z) < 1e-4) cam.z = zt
      // soczewka: między siatką a listą; im szybciej lecimy, tym mocniej się wygina; przy otwartym projekcie prawie płasko
      const me = easeInOut(s.m)
      const speed = red ? 0 : Math.min(0.55, Math.hypot(s.vx, s.vy) * cam.z * 0.014) * (1 - me * 0.7)
      if (still) {
        const kt = s.hold ? START.k : s.open >= 0 ? 0.05 : BASE_LENS + (listLens() - BASE_LENS) * me + speed
        cam.k += (kt - cam.k) * (red ? 1 : 1 - Math.pow(1 - 0.06, dt))
        if (Math.abs(kt - cam.k) < 1e-4) cam.k = kt
      }

      boxes()

      // projekt pod kursorem (kursor liczony względem kadru)
      const lx = s.mx - left, ly = s.my - top
      const inside = s.mx >= 0 && lx >= 0 && ly >= 0 && lx <= vw && ly <= vh
      if (s.open < 0) {
        const h = visible && still && !s.hold && !s.drag && !s.touch && inside ? pick(lx, ly) : -1
        if (h >= 0 && s.hc !== h) {
          s.hc = h
          s.ha = 0
        }
        s.hov = h
      }
      const goal = s.hov >= 0 ? 1 : 0
      s.ha += (goal - s.ha) * (red ? 1 : 0.2)
      if (Math.abs(goal - s.ha) < 0.002) s.ha = goal
      const hover = s.open < 0 && visible && !s.hold ? s.hov : -1
      // etykieta przy kursorze tylko w siatce (w liście tytuł jest w wierszu)
      on.hover(hover >= 0 && s.m < 0.5 ? hover : null, s.mx, s.my)
      canvas.classList.toggle('hot', hover >= 0)

      if (!visible) return false
      // rysujemy tylko wtedy, gdy coś się zmieniło (w spoczynku karta graficzna odpoczywa)
      const lensed = pageLens(), glass = moveBall(dt)
      const key = [cam.ox, cam.oy, cam.z, cam.k, s.ha, s.hc, s.m, ...glass].map((v) => v.toFixed(3)).join()
      if (key === s.last && !s.force) return false
      s.last = key
      s.force = false
      renderer.draw({
        ox: cam.ox, oy: cam.oy, zoom: cam.z, lens: cam.k,
        cellW: layout.cw, cellH: layout.ch, dpr,
        time: red ? 0 : now / 1000,
        rects,
        hover: s.hc,
        hoverAmt: s.ha,
        morph: s.m,
        focus: Math.min(1, BASE_LENS * 2.6) * (1 - me * 0.5),
        ...lensed,
        ball: glass,
      })
      return true
    },

    setView(v, instant) {
      if (v === s.view) return
      boxes()
      const i = nearest() // projekt ze środka kadru zostaje na środku po zmianie widoku
      s.view = v
      s.mt = v === 'list' ? 1 : 0
      ;[s.tox, s.toy] = aim(i, v)
      s.tz = 1
      s.qx = s.qy = s.vx = s.vy = 0
      s.fly = true
      if (instant || red) {
        s.m = s.mt
        cam.ox = s.tox
        cam.oy = s.toy
        s.fly = false
      }
      s.force = true
    },

    wheel(e) {
      if (!visible || s.hold || trip || zone !== 'work') return
      const unit = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? vh : 1 // kółko liczone w liniach/stronach → piksele
      let dx = e.deltaX * unit, dy = e.deltaY * unit
      if (e.shiftKey && !dx) {
        dx = dy // Shift + kółko: w bok
        dy = 0
      }
      if (s.view === 'list') dx = 0 // lista jeździ tylko w górę i w dół
      if (s.open >= 0) on.close()
      s.fly = false
      const now = performance.now()
      s.wheelT = now
      // kamera już stoi (albo zaraz stanie) przy brzegu, a kółko dalej pcha w tę stronę: zbieramy „pchnięcie”
      const ed = edges()
      if (Math.abs(dy) > Math.abs(dx) && dy !== 0) {
        const dir = dy < 0 ? -1 : 1
        const y = cam.oy + s.qy
        const at = dir < 0 ? y <= ed.y0 + 1 : y >= ed.y1 - 1
        if (at) {
          if (s.pushDir !== dir) s.push = 0
          s.pushDir = dir
          s.push += Math.abs(dy)
          pull(dir, s.push / PUSH)
          if (s.push >= PUSH) {
            s.push = 0
            s.pushDir = 0
            pull(0, 0)
            s.qx = s.qy = 0
            on.exit(dir)
            return
          }
        } else if (s.pushDir) {
          s.push = 0
          s.pushDir = 0
          pull(0, 0)
        }
      }
      s.qx += dx / cam.z
      s.qy += dy / cam.z
      s.vx = s.vy = 0
      on.interact()
    },

    travel(to, instant) {
      const from = zone
      zone = to
      s.vx = s.vy = s.qx = s.qy = 0
      s.fly = false
      s.push = 0
      s.pushDir = 0
      const c = spot(to, from)
      if (instant || red || !sized) {
        land(c)
        return Promise.resolve()
      }
      const far = from !== 'work' && to !== 'work'
      return new Promise((done) => {
        trip = { from: { ...cam }, to: c, t0: performance.now(), ms: far ? TRIP_MS * 1.5 : TRIP_MS, done }
      })
    },

    setPage(id, p) {
      fitPage(id, p)
      if (id === 'hero' && zone === 'hero' && !trip) cam.oy = zoneY('hero') // zapas drogi zależy od miejsca przycisku
    },
    pageRect(id, r) {
      const { k, c } = pages[id] ?? { k: 0, c: 1 }
      const cx = left + vw / 2, cy = top + vh / 2 + (id === 'rest' ? scrolled : 0), flat = { ox: 0, oy: 0, z: 1, k }
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
      for (const [x, y] of [[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.h], [r.x + r.w, r.y + r.h]] as const) {
        const [px, py] = toScreen((x - cx) * c, (y - cy) * c, vw, vh, flat)
        x0 = Math.min(x0, px)
        x1 = Math.max(x1, px)
        y0 = Math.min(y0, py)
        y1 = Math.max(y1, py)
      }
      return { x: x0 + left, y: y0 + top, w: x1 - x0, h: y1 - y0 }
    },
    tug(px) {
      tugTo = px
    },

    scroll(top) {
      scrolled = top
    },

    hold(instant) {
      if (red) return
      s.hold = true
      s.vx = s.vy = s.qx = s.qy = 0
      if (instant) {
        cam.z = START.z
        cam.k = START.k
      }
    },

    release(instant) {
      s.hold = false
      s.force = true
      if (instant) {
        cam.z = s.tz
        cam.k = s.mt > 0.5 ? listLens() : BASE_LENS
      }
    },

    arrive(dir) {
      const e = edges()
      s.fly = false
      s.vx = s.vy = s.qx = s.qy = 0
      // zaczynamy odrobinę za brzegiem, kamera sama „wjeżdża” na miejsce
      cam.oy = dir < 0 ? e.y0 - 90 / cam.z : e.y1 + 90 / cam.z
      cam.ox = clamp(cam.ox, e.x0, e.x1)
      s.force = true
    },

    atEdge(dir) {
      const e = edges()
      return dir < 0 ? cam.oy <= e.y0 + 2 : cam.oy >= e.y1 - 2
    },

    open(i) {
      if (i >= 0 && i < n) openIdx(i)
    },

    focusOn(i, fly) {
      if (!sized) {
        first = i // jeszcze nie znamy rozmiaru kadru: ustawimy kamerę przy pierwszym resize
        return
      }
      if (fly && !red) {
        ;[s.tox, s.toy] = aim(i, s.view)
        s.vx = s.vy = s.qx = s.qy = 0
        s.fly = true
        return
      }
      ;[cam.ox, cam.oy] = aim(i, s.view)
      s.tox = cam.ox
      s.toy = cam.oy
      s.vx = s.vy = s.qx = s.qy = 0
      s.fly = false
      s.force = true
    },

    openCenter() {
      boxes()
      openIdx(nearest())
    },

    imageRect(i) {
      boxes()
      const x0 = rects[4 * i]!, y0 = rects[4 * i + 1]!, w = rects[4 * i + 2]! - x0, h = rects[4 * i + 3]! - y0
      // sam obrazek: w kaflu górna część (bez podpisu), w wierszu miniatura; w trakcie przejścia coś pomiędzy (jak w shaderze)
      const m = morphOf(s.m, i, n), span = 1 + (TILE.img / TILE.h - 1) * m
      const sx0 = thumb[0] * m, sy0 = thumb[1] * m, sx1 = 1 + (thumb[2] - 1) * m, sy1 = 1 + (thumb[3] - 1) * m
      const ax = x0 + sx0 * w, bx = x0 + sx1 * w
      const ay = y0 + sy0 * h, by = ay + (sy1 - sy0) * h * ((TILE.img / TILE.h) / span)
      const xm = (ax + bx) / 2, ym = (ay + by) / 2
      let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity
      // rogi i środki boków: soczewka wybrzusza boki, więc same rogi to za mało
      for (const [wx, wy] of [[ax, ay], [xm, ay], [bx, ay], [bx, ym], [bx, by], [xm, by], [ax, by], [ax, ym]] as const) {
        const [px, py] = toScreen(wx, wy, vw, vh, cam)
        l = Math.min(l, px)
        r = Math.max(r, px)
        t = Math.min(t, py)
        b = Math.max(b, py)
      }
      return { x: l + left, y: t + top, w: r - l, h: b - t }
    },

    unzoom() {
      if (s.open < 0) return
      const i = s.open
      s.open = -1
      s.tz = 1
      // w siatce wracamy na środek kafla; przy przeciąganiu nie, bo kamerę prowadzi wtedy palec/mysz
      if (s.view === 'grid' && !s.drag) {
        ;[s.tox, s.toy] = aim(i, 'grid')
        s.fly = true
      }
      s.hov = -1
    },

    nudge(dx, dy) {
      if (s.open >= 0) on.close()
      s.fly = false
      // strzałki: o jeden kafel albo jeden wiersz
      if (s.view === 'grid') {
        s.qx += dx * layout.cw
        s.qy += dy * layout.ch * 0.5
      } else s.qy += dy * list.h
      on.interact()
    },
  }
  return grid
}
