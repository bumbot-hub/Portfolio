// Linijka pod menu. W siatce podziałka jest wygięta tą samą soczewką co scena,
// w hero wybrzusza się pod kursorem jak znaki ASCII.
//
// Żeby nic nie skakało w ruchu:
// - każda kreska i podpis jest przypięty do stałego miejsca w świecie (co 20 px świata),
// - to, czy je widać, zależy tylko od tego, jak gęsto leżą w danym miejscu ekranu
//   (tam, gdzie soczewka je ściska, płynnie gasną zamiast znikać),
// - pozycje liczymy z dokładnością do piksela urządzenia, a nie pełnego piksela CSS.

import { lensScale, type Camera } from '../grid/math'
import { alpha, fonts, token } from '../lib/tokens'

export interface RulerState {
  hero: boolean
  cursorX: number
  radius: number
  cam: Camera | null
}

const FLAT: Camera = { ox: 0, oy: 0, z: 1, k: 0 }
const H = 22
const STEP = 20 // kreska co 20 px świata, co piąta (100) dłuższa
const TICK_GAP = [3, 6] // kreski gasną, gdy są bliżej niż 6 px, i znikają poniżej 3 px
const LABEL_GAP = [56, 80] // to samo dla podpisów
// Podpisy co 100, a gdzie jest ciasno: co 200, 1000, 2000… Każdy poziom jest wielokrotnością poprzedniego,
// więc podpisy z różnych poziomów nigdy na siebie nie wejdą.
const LABEL_STEPS = [100, 200, 1000, 2000, 10000, 20000, 100000]

/** 0 poniżej a, 1 powyżej b, płynnie pomiędzy. */
const fade = (v: number, [a, b]: number[]) => Math.max(0, Math.min(1, (v - (a ?? 0)) / ((b ?? 1) - (a ?? 0))))

/** Największy krok podpisu, którego wielokrotnością jest wartość (np. 3000 → 1000). */
function labelStep(v: number) {
  let best = 0
  for (const s of LABEL_STEPS) if (v % s === 0) best = s
  return best
}

export function createRuler(canvas: HTMLCanvasElement) {
  const g = canvas.getContext('2d')!
  const accent = token('--accent')
  const base = alpha('--ink', 0.16), small = alpha('--ink', 0.25), big = alpha('--ink', 0.6), label = alpha('--ink', 0.45)
  const mono = fonts().mono
  let vw = 0, vh = 0, dpr = 1
  let world = new Float64Array(0) // pozycja w świecie dla każdej krawędzi piksela linijki

  const snap = (x: number) => Math.round(x * dpr) / dpr // do piksela urządzenia

  return {
    resize(w: number, h: number, d: number) {
      vw = w
      vh = h
      dpr = d
      canvas.width = Math.round(vw * dpr)
      canvas.height = Math.round(H * dpr)
      world = new Float64Array(Math.ceil(vw) + 2)
    },

    draw(st: RulerState) {
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, vw, H)
      g.globalAlpha = 1
      g.fillStyle = base
      g.fillRect(0, 0, vw, 1)

      if (st.hero) {
        const mx = st.cursorX < 0 ? vw / 2 : st.cursorX, R = st.radius * 1.3
        for (let i = 0; i * STEP <= vw + STEP; i++) {
          const dx = i * STEP - mx, u = Math.max(0, 1 - Math.abs(dx) / R), major = i % 5 === 0
          g.fillStyle = major ? big : small
          g.fillRect(snap(mx + dx * (1 + 0.5 * u * u)), 1, 1, major ? 9 : 5)
        }
        g.fillStyle = accent
        g.fillRect(snap(mx), 1, 1, 14)
        return
      }

      // 1. Dla każdego piksela linijki: gdzie w świecie wypada (przez soczewkę).
      const cam = st.cam ?? FLAT
      const s = 0.5 * Math.min(vw, vh)
      for (let x = 0; x < world.length; x++) {
        const px = (x - vw / 2) / s
        world[x] = (px * lensScale(px * px, cam.k) * s) / cam.z + cam.ox
      }

      // 2. Kreski: między pikselem x i x+1 leżą wszystkie wielokrotności STEP z przedziału [world[x], world[x+1]).
      g.font = `500 11px ${mono}`
      for (let x = 0; x < world.length - 1; x++) {
        const w0 = world[x] ?? 0, w1 = world[x + 1] ?? 0, d = w1 - w0 // ile świata na 1 px ekranu
        if (d <= 0) continue
        for (let t = Math.ceil(w0 / STEP); t * STEP < w1; t++) {
          const v = t * STEP, major = t % 5 === 0
          const a = fade(((major ? 5 : 1) * STEP) / d, TICK_GAP)
          if (a <= 0) continue
          const sx = snap(x + (v - w0) / d)
          g.globalAlpha = a
          g.fillStyle = major ? big : small
          g.fillRect(sx, 1, 1, major ? 9 : 5)
          if (!major) continue
          const la = fade(labelStep(Math.abs(v)) / d, LABEL_GAP)
          if (la <= 0) continue
          g.globalAlpha = la
          g.fillStyle = label
          g.fillText(String(v), sx + 3, 20)
        }
      }
      g.globalAlpha = 1
      g.fillStyle = accent
      g.fillRect(snap(vw / 2), 1, 1, 14)
    },
  }
}
