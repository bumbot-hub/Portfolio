// Etykieta projektu pod kursorem w siatce (tytuł, kategoria, rok).

import type { Project } from '../data/types'
import { $ } from '../lib/dom'

export function createTag(projects: Project[]) {
  const tag = $('tag')
  const title = tag.querySelector('b')!, meta = tag.querySelector('span')!
  let shownFor = -1, shown = false

  return {
    hover(i: number | null, x: number, y: number) {
      const p = i === null ? undefined : projects[i]
      if (!p || i === null) {
        if (shown) {
          tag.style.opacity = '0'
          shown = false
        }
        return
      }
      if (i !== shownFor) {
        shownFor = i
        title.textContent = p.title
        meta.textContent = `${p.category} · ${p.year}`
      }
      const w = tag.offsetWidth
      tag.style.transform = `translate(${Math.min(x + 16, innerWidth - w - 8)}px, ${Math.min(y + 18, innerHeight - 60)}px)`
      if (!shown) {
        tag.style.opacity = '1'
        shown = true
      }
    },
  }
}
