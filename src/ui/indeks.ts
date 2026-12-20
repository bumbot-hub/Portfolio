// Indeks: wszystkie prace jako lista (szybki widok dla rekrutera).

import type { Project } from '../data/types'
import { esc } from '../lib/dom'

export function renderIndeks(root: HTMLElement, projects: Project[], thumbs: string[], onPick: (i: number) => void): void {
  root.innerHTML = projects
    .map(
      (p, i) => `<button class="row" data-i="${i}">
        <img alt="" src="${esc(thumbs[i] ?? '')}" loading="lazy" decoding="async">
        <span><b>${esc(p.title)}</b><small>${esc(p.category)}</small></span>
        <span class="mono">${p.year}</span>
      </button>`,
    )
    .join('')
  root.addEventListener('click', (e) => {
    const row = (e.target as HTMLElement).closest<HTMLElement>('.row')
    if (row) onPick(Number(row.dataset.i))
  })
}
