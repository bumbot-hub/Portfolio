// Stopka „W kadrze” i etykieta projektu pod kursorem.

import type { Project } from '../data/types'
import { $ } from '../lib/dom'
import { scramble } from '../lib/scramble'

export function createReadout(projects: Project[]) {
  const index = $('fi'), name = $('fn'), meta = $('fc'), tag = $('tag')
  const tagTitle = tag.querySelector('b')!, tagMeta = tag.querySelector('span')!
  const total = projects.length
  let tagFor = -1, tagShown = false

  return {
    focus(i: number) {
      const p = projects[i]
      if (!p) return
      index.textContent = `${String(i + 1).padStart(2, '0')}/${String(total).padStart(2, '0')}`
      scramble(name, p.title)
      meta.textContent = `${p.category} · ${p.year}`
    },

    hover(i: number | null, x: number, y: number) {
      const p = i === null ? undefined : projects[i]
      if (!p || i === null) {
        if (tagShown) {
          tag.style.opacity = '0'
          tagShown = false
        }
        return
      }
      if (i !== tagFor) {
        tagFor = i
        tagTitle.textContent = p.title
        tagMeta.textContent = `${p.category} · ${p.year}`
      }
      const w = tag.offsetWidth
      tag.style.transform = `translate(${Math.min(x + 16, innerWidth - w - 8)}px, ${Math.min(y + 18, innerHeight - 60)}px)`
      if (!tagShown) {
        tag.style.opacity = '1'
        tagShown = true
      }
    },
  }
}
