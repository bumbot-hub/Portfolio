// Linijka pod menu. W siatce podziałka jest wygięta tą samą soczewką co scena,
// w hero wybrzusza się pod kursorem jak znaki ASCII.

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

export function createRuler(canvas: HTMLCanvasElement) {
  const g = canvas.getContext('2d')!
  const accent = token('--accent')
  const base = alpha('--ink', 0.16), small = alpha('--ink', 0.25), big = alpha('--ink', 0.6), label = alpha('--ink', 0.45)
  const mono = fonts().mono
  let vw = 0, vh = 0, dpr = 1

  return {
    resize(w: number, h: number, d: number) {
      vw = w
      vh = h
      dpr = d
      canvas.width = Math.round(vw * dpr)
      canvas.height = Math.round(H * dpr)
    },

    draw(st: RulerState) {
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, vw, H)
      g.fillStyle = base
      g.fillRect(0, 0, vw, 1)

      if (st.hero) {
        const mx = st.cursorX < 0 ? vw / 2 : st.cursorX, R = st.radius * 1.3
        for (let i = 0; i * 20 <= vw + 20; i++) {
          const dx = i * 20 - mx, u = Math.max(0, 1 - Math.abs(dx) / R), major = i % 5 === 0
          g.fillStyle = major ? big : small
          g.fillRect(Math.round(mx + dx * (1 + 0.5 * u * u)), 1, 1, major ? 9 : 5)
        }
        g.fillStyle = accent
        g.fillRect(Math.round(mx), 1, 1, 14)
        return
      }

      // dla każdego piksela linijki liczymy, gdzie w świecie wypada (przez soczewkę), i stawiamy kreskę co 20 px świata
      const cam = st.cam ?? FLAT
      const s = 0.5 * Math.min(vw, vh)
      g.font = `500 11px ${mono}`
      let prev: number | null = null, lastTick = -99, lastLabel = -99
      for (let x = 0; x <= vw; x++) {
        const px = (x - vw / 2) / s
        const wx = (px * lensScale(px * px, cam.k) * s) / cam.z + cam.ox
        const t = Math.floor(wx / 20)
        if (prev !== null && t !== prev && x - lastTick >= 3) {
          const major = t % 5 === 0
          g.fillStyle = major ? big : small
          g.fillRect(x, 1, 1, major ? 9 : 5)
          lastTick = x
          if (major && x - lastLabel >= 46 && x < vw - 40) {
            g.fillStyle = label
            g.fillText(String(t * 20), x + 3, 20)
            lastLabel = x
          }
        }
        prev = t
      }
      g.fillStyle = accent
      g.fillRect(Math.round(vw / 2), 1, 1, 14)
    },
  }
}
