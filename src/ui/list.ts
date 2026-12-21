// Widok listy w sekcji Work (przełącznik ☰): wszystkie prace pod sobą.
// Delikatna soczewka: wiersze blisko kursora odrobinę rosną. Słabiej niż na imieniu w hero,
// bo tytuły mają się dać szybko przeczytać.

import type { Rect } from '../grid/grid'
import type { Project } from '../data/types'
import { esc } from '../lib/dom'
import { reducedMotion as red } from '../lib/motion'

const REACH = 1.3 // zasięg soczewki w wysokościach wiersza
const EASE = 0.2 // jak szybko wiersze doganiają kursor (0–1 na klatkę)

export interface List {
  /** Klatka animacji soczewki. */
  frame(): void
  /** Gdzie w oknie jest miniatura projektu i (null, gdy jej nie widać). */
  thumbRect(i: number): Rect | null
}

export function createList(root: HTMLElement, projects: Project[], thumbs: string[], onPick: (i: number) => void): List {
  root.innerHTML = projects
    .map(
      (p, i) => `<button class="row" data-i="${i}">
        <img alt="" src="${esc(thumbs[i] ?? '')}" loading="lazy" decoding="async">
        <span class="rt"><b>${esc(p.title)}</b><small>${esc(p.category)}</small></span>
        <span class="mono">${p.year}</span>
        <span class="go" aria-hidden="true">→</span>
      </button>`,
    )
    .join('')
  root.addEventListener('click', (e) => {
    const row = (e.target as HTMLElement).closest<HTMLElement>('.row')
    if (row) onPick(Number(row.dataset.i))
  })

  const rows = Array.from(root.querySelectorAll<HTMLElement>('.row'))
  const f = rows.map(() => 0) // „powiększenie” wiersza, 0–1
  let y = -1 // kursor nad listą (px w oknie), -1 = poza listą

  if (!red) {
    root.addEventListener('pointermove', (e) => {
      y = e.pointerType === 'mouse' ? e.clientY : -1
    })
    root.addEventListener('pointerleave', () => {
      y = -1
    })
    addEventListener('scroll', () => {
      if (!root.matches(':hover')) y = -1
    }, { passive: true })
  }

  return {
    frame() {
      if (red || root.hidden) return
      let rects: DOMRect[] | null = null
      rows.forEach((row, i) => {
        let goal = 0
        if (y >= 0) {
          rects ??= rows.map((r) => r.getBoundingClientRect())
          const r = rects[i]!
          const d = (y - (r.top + r.height / 2)) / (r.height * REACH)
          goal = Math.exp(-d * d)
        }
        const now = f[i]!
        if (Math.abs(goal - now) < 0.002 && now === goal) return
        const next = Math.abs(goal - now) < 0.002 ? goal : now + (goal - now) * EASE
        f[i] = next
        row.style.setProperty('--f', next.toFixed(3))
      })
    },

    thumbRect(i) {
      if (root.hidden) return null
      const img = rows[i]?.querySelector('img')
      if (!img) return null
      const r = img.getBoundingClientRect()
      if (r.bottom < 0 || r.top > innerHeight || r.width < 1) return null
      return { x: r.left, y: r.top, w: r.width, h: r.height }
    },
  }
}
