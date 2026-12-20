// Boczny panel z case study projektu.

import type { Project } from '../data/types'
import { esc } from '../lib/dom'

export interface Panel {
  readonly isOpen: boolean
  project(p: Project, go: { prev(): void; next(): void }): void
  close(): void
}

export function createPanel(el: HTMLElement, onClose: () => void): Panel {
  let nav: { prev(): void; next(): void } | null = null

  el.addEventListener('click', (e) => {
    const target = e.target as HTMLElement
    if (target.closest('[data-close]')) {
      onClose()
      return
    }
    const go = target.closest<HTMLElement>('[data-go]')?.dataset.go
    if (go === 'prev') nav?.prev()
    if (go === 'next') nav?.next()
  })

  const head = (meta: string) =>
    `<div class="ph"><p class="meta">${esc(meta)}</p><button class="x" data-close aria-label="Close">×</button></div>`

  const show = (html: string) => {
    el.innerHTML = html
    el.classList.add('on')
    el.scrollTop = 0
  }

  return {
    get isOpen() {
      return el.classList.contains('on')
    },

    project(p, go) {
      nav = go
      const meta = [p.category, p.client, String(p.year)].filter(Boolean).join(' · ')
      const body = (p.body ?? []).map((t) => `<p>${esc(t)}</p>`).join('')
      const media = p.gallery.length
        ? `<div class="gal">${p.gallery.map((src, i) => `<img src="${esc(src)}" alt="${esc(p.title)}, image ${i + 1}" loading="lazy" decoding="async">`).join('')}</div>`
        : // projekt bez obrazków: puste ramki z podpowiedzią (01.jpg, 02.jpg… w folderze projektu)
          `<div class="slots"><div>Cover</div><div>Mockup</div><div>Sketches &amp; process</div><div>Motion</div></div>
           <p class="note">Images coming soon.</p>`
      show(
        head(meta) +
          `<h2>${esc(p.title)}</h2><p>${esc(p.summary)}</p>${body}${media}` +
          `<div class="pn"><button data-go="prev">← Previous</button><button data-go="next">Next →</button></div>`,
      )
    },

    close() {
      el.classList.remove('on')
      nav = null
    },
  }
}
