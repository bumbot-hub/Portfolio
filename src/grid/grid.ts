// Sterowanie siatką: kamera, przeciąganie z inercją, kółko, wybór kafla i przelot do projektu.

import type { Project } from '../data/types'
import { reducedMotion as red } from '../lib/motion'
import { rgb01, token } from '../lib/tokens'
import { TILE, type Atlas } from './atlas'
import { createRenderer } from './lens'
import { arrange, blockSize, bounds, cellOfProject, closest, pick, toScreen, type Camera, type Cell, type Layout } from './math'

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export interface GridEvents {
  open(i: number): void // kliknięto kafel: pokaż projekt
  close(): void // przeciągnięcie albo klik w tło zamyka projekt
  focus(i: number): void // zmienił się projekt na środku kadru
  hover(i: number | null, x: number, y: number): void
  interact(): void // użytkownik ruszył siatkę (chowamy podpowiedź)
}

export interface Grid {
  readonly cam: Camera
  /** Rysuj siatkę (wyłączone, gdy zasłania ją hero). */
  visible: boolean
  /** Reaguj na kursor (wyłączone w trakcie przejścia z hero). */
  interactive: boolean
  resize(vw: number, vh: number, dpr: number): void
  frame(now: number): void
  open(i: number): void
  /** Gdzie na ekranie jest teraz obrazek kafla projektu i (z tego „wyrasta” pop-up). */
  imageRect(i: number): Rect
  unzoom(): void
  /** Zamroź kamerę w „oddaleniu” (stan pod hero). */
  hold(): void
  release(): void
  nudge(dx: number, dy: number): void
}

const BASE_LENS = 0.8 // siła soczewki w spoczynku
const GAP = 0.06 // margines wokół kafla, jako część szerokości komórki (ten sam jest w shaderze)
const CELL_RATIO = ((1 - 2 * GAP) * TILE.h) / TILE.w + 2 * GAP // wysokość komórki / szerokość
const START = { z: 0.5, k: 2.6 } // kamera pod hero: oddalona i mocno wygięta

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

export function createGrid(canvas: HTMLCanvasElement, gl: WebGLRenderingContext, projects: Project[], atlas: Atlas, on: GridEvents): Grid {
  const n = projects.length
  const [cols, rows] = blockSize(n)
  const { slots, slotOf } = arrange(n, cols, rows, CELL_RATIO) // projekt 01 na środku, reszta wokół
  const layout: Layout = { cw: 300, ch: 300 * CELL_RATIO, gp: 300 * GAP, n, cols, rows, slots, slotOf }
  let edge = bounds(layout) // dokąd może dojechać środek kadru (przeliczane przy zmianie rozmiaru)
  const cam: Camera = red ? { ox: 0, oy: 0, z: 1, k: BASE_LENS } : { ox: 0, oy: 0, ...START }
  const renderer = createRenderer(gl, atlas, {
    count: n,
    block: [cols, rows],
    slots,
    bg: rgb01(token('--bg')),
    accent: rgb01(token('--accent')),
  })

  /** Ruch kamery o d: za brzegiem bloku coraz ciężej (jak guma), z powrotem do prac normalnie. */
  function resist(pos: number, d: number, lo: number, hi: number) {
    const over = pos < lo ? lo - pos : pos > hi ? pos - hi : 0
    const outward = (pos <= lo && d < 0) || (pos >= hi && d > 0)
    return outward ? (d * 0.5) / (1 + over / (layout.cw * 0.6)) : d
  }

  // stan ruchu (cele, prędkości, przeciąganie, hover, otwarty projekt)
  const s = {
    tox: 0, toy: 0, tz: 1, vx: 0, vy: 0, fly: false,
    drag: false, moved: 0, lx: 0, ly: 0, lt: 0, mx: -1, my: -1, touch: false,
    hov: null as Cell | null, hc: null as Cell | null, ha: 0,
    open: -1, cell: null as Cell | null, hold: true, t: 0, frame: 0, focus: -1,
  }
  let vw = 0, vh = 0, dpr = 1, sized = false
  const same = (a: Cell | null, b: Cell) => !!a && a.cx === b.cx && a.cy === b.cy

  function openCell(h: Cell) {
    s.open = h.i
    s.cell = h
    s.hov = h
    if (!same(s.hc, h)) s.ha = 0
    s.hc = h
    // kafel leci na środek kadru i się przybliża (za pop-upem projektu, który z niego wyrasta)
    const tw = layout.cw - 2 * layout.gp, th = layout.ch - 2 * layout.gp
    s.tz = Math.min((vh * 0.6) / th, (vw * 0.6) / tw)
    s.tox = h.x
    s.toy = h.y
    s.fly = true
    s.vx = s.vy = 0
    on.open(h.i)
    on.interact()
  }

  // ===== Wskaźnik (mysz, dotyk, rysik) =====
  canvas.addEventListener('pointerdown', (e) => {
    if (!grid.interactive) return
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
    s.vx = s.vy = 0
    canvas.classList.add('drag')
  })
  canvas.addEventListener('pointermove', (e) => {
    s.mx = e.clientX
    s.my = e.clientY
    if (e.pointerType === 'mouse') s.touch = false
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
    const mx = resist(cam.ox, -dx / cam.z, edge.x0, edge.x1)
    const my = resist(cam.oy, -dy / cam.z, edge.y0, edge.y1)
    cam.ox += mx
    cam.oy += my
    s.vx = s.vx * 0.5 + mx * 0.5
    s.vy = s.vy * 0.5 + my * 0.5
  })
  const up = (e: PointerEvent) => {
    if (!s.drag) return
    s.drag = false
    canvas.classList.remove('drag')
    if (performance.now() - s.lt > 90) s.vx = s.vy = 0 // przytrzymane przed puszczeniem: bez rzutu
    if (s.moved >= 6) return
    s.vx = s.vy = 0
    const h = pick(e.clientX, e.clientY, vw, vh, cam, layout)
    if (h) {
      if (s.open >= 0 && same(s.cell, h)) on.close()
      else openCell(h)
    } else if (s.open >= 0) on.close()
  }
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', up)
  canvas.addEventListener('pointerleave', () => {
    if (!s.drag) s.mx = -1
  })
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      if (!grid.interactive) return
      if (s.open >= 0) on.close()
      s.fly = false
      const m = e.deltaMode === 1 ? 16 : 1 // kółko liczone w liniach (Firefox) → piksele
      const mx = resist(cam.ox, (e.deltaX * m) / cam.z, edge.x0, edge.x1)
      const my = resist(cam.oy, (e.deltaY * m) / cam.z, edge.y0, edge.y1)
      cam.ox += mx
      cam.oy += my
      s.vx = mx * 0.12
      s.vy = my * 0.12
      on.interact()
    },
    { passive: false },
  )

  const grid: Grid = {
    cam,
    visible: false,
    interactive: false,

    resize(w, h, d) {
      vw = w
      vh = h
      dpr = d
      canvas.width = Math.round(vw * dpr)
      canvas.height = Math.round(vh * dpr)
      layout.cw = Math.max(210, Math.min(360, Math.min(vw, vh) * 0.42))
      layout.gp = layout.cw * GAP
      layout.ch = layout.cw * CELL_RATIO
      renderer.resize(canvas.width, canvas.height)
      edge = bounds(layout)
      if (!sized) {
        // start: projekt 01 (stoi na środku bloku) na środku kadru
        const first = cellOfProject(0, layout)
        cam.ox = s.tox = first.x
        cam.oy = s.toy = first.y
        sized = true
      }
    },

    frame(now) {
      const dt = Math.min(50, now - (s.t || now)) / 16.67
      s.t = now
      // inercja po puszczeniu
      if (!s.drag && !s.fly) {
        cam.ox += s.vx * dt
        cam.oy += s.vy * dt
        const damp = Math.pow(red ? 0.5 : 0.92, dt)
        s.vx *= damp
        s.vy *= damp
      }
      // brzegi: kamera za blokiem wraca do prac (nie przy otwartym projekcie, przelocie ani pod hero)
      if (!s.drag && !s.fly && !s.hold && s.open < 0) {
        const tx = clamp(cam.ox, edge.x0, edge.x1), ty = clamp(cam.oy, edge.y0, edge.y1)
        const pull = red ? 1 : 1 - Math.pow(1 - 0.12, dt), brake = Math.pow(0.7, dt)
        if (tx !== cam.ox) {
          cam.ox += (tx - cam.ox) * pull
          s.vx *= brake
        }
        if (ty !== cam.oy) {
          cam.oy += (ty - cam.oy) * pull
          s.vy *= brake
        }
      }
      // przelot do celu (otwarcie projektu)
      if (s.fly) {
        const a = red ? 1 : 1 - Math.pow(1 - 0.085, dt)
        cam.ox += (s.tox - cam.ox) * a
        cam.oy += (s.toy - cam.oy) * a
        if (Math.abs(s.tox - cam.ox) + Math.abs(s.toy - cam.oy) < 0.2) s.fly = false
      }
      if (!s.hold) {
        cam.z += (s.tz - cam.z) * (red ? 1 : 1 - Math.pow(1 - 0.07, dt))
        // im szybciej lecimy, tym mocniej wygina się soczewka; przy otwartym projekcie prawie płasko
        const speed = red ? 0 : Math.min(0.55, Math.hypot(s.vx, s.vy) * cam.z * 0.014)
        const target = s.open >= 0 ? 0.05 : BASE_LENS + speed
        cam.k += (target - cam.k) * (red ? 1 : 1 - Math.pow(1 - 0.06, dt))
      }

      // kafel pod kursorem
      if (s.open < 0) {
        const h = grid.interactive && !s.drag && !s.touch && s.mx >= 0 && !s.hold ? pick(s.mx, s.my, vw, vh, cam, layout) : null
        if (h && !same(s.hc, h)) {
          s.hc = h
          s.ha = 0
        }
        s.hov = h
      }
      s.ha += ((s.hov ? 1 : 0) - s.ha) * (red ? 1 : 0.2)
      const hover = s.open < 0 ? s.hov : null
      on.hover(hover ? hover.i : null, s.mx, s.my)
      canvas.classList.toggle('hot', !!hover)

      // projekt na środku kadru (co 4 klatki wystarczy)
      if (++s.frame % 4 === 0) {
        const f = s.open >= 0 && s.cell ? s.cell : closest(cam.ox, cam.oy, layout)
        if (f.i !== s.focus) {
          s.focus = f.i
          on.focus(f.i)
        }
      }

      if (!grid.visible) return
      renderer.draw({
        ox: cam.ox, oy: cam.oy, zoom: cam.z, lens: cam.k,
        cellW: layout.cw, cellH: layout.ch, dpr,
        time: red ? 0 : now / 1000,
        hover: s.hc ? [s.hc.cx, s.hc.cy] : [1e5, 1e5],
        hoverAmt: s.ha,
        focus: Math.min(1, BASE_LENS * 2.6),
      })
    },

    open(i) {
      if (i >= 0 && i < n) openCell(cellOfProject(i, layout))
    },

    imageRect(i) {
      const c = cellOfProject(i, layout)
      const grow = 1 + 0.04 * (same(s.hc, c) ? s.ha : 0) // kafel pod kursorem jest o 4% większy (shader, krok 5)
      const tw = (layout.cw - 2 * layout.gp) * grow, th = (layout.ch - 2 * layout.gp) * grow
      const x0 = c.x - tw / 2, x1 = c.x + tw / 2
      const y0 = c.y - th / 2, y1 = y0 + (th * TILE.img) / TILE.h // sam obrazek, bez podpisu pod nim
      const xm = c.x, ym = (y0 + y1) / 2
      let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity
      // rogi i środki boków: soczewka wybrzusza boki, więc same rogi to za mało
      for (const [wx, wy] of [[x0, y0], [xm, y0], [x1, y0], [x1, ym], [x1, y1], [xm, y1], [x0, y1], [x0, ym]] as const) {
        const [sx, sy] = toScreen(wx, wy, vw, vh, cam)
        l = Math.min(l, sx)
        r = Math.max(r, sx)
        t = Math.min(t, sy)
        b = Math.max(b, sy)
      }
      return { x: l, y: t, w: r - l, h: b - t }
    },

    unzoom() {
      if (s.open < 0) return
      s.open = -1
      s.tz = 1
      // wracamy na środek kafla; przy przeciąganiu nie, bo kamerę prowadzi wtedy palec/mysz
      if (s.cell && !s.drag) {
        s.tox = s.cell.x
        s.toy = s.cell.y
        s.fly = true
      }
      s.hov = null
    },

    hold() {
      s.hold = true
      s.vx = s.vy = 0
      if (!red) {
        cam.k = START.k
        cam.z = START.z
      }
    },

    release() {
      s.hold = false
    },

    nudge(dx, dy) {
      if (s.open >= 0) on.close()
      s.fly = false
      s.vx += dx * 9
      s.vy += dy * 9
      on.interact()
    },
  }
  return grid
}
