// Prosta wersja treści, wpisywana w HTML przy budowaniu (pages.ts): sam tekst, obrazki i linki.
// Czytają ją wyszukiwarki, AI i przeglądarki bez JavaScriptu. Pozostali widzą zwykły pop-up (src/ui/case.ts),
// a ten blok jest ukryty (.plain w app.css). Teksty są te same, bo pochodzą z tych samych project.ts.

import { esc } from '../lib/dom.ts'
import type { CaseImage, Project, Section } from './types'

/** Czy projekt ma już treść (puste kafle „Coming soon.” nie trafiają do wyszukiwarek). */
export const isReady = (p: Project) => p.summary !== 'Coming soon.'

const paras = (a?: string[]) => (a ?? []).map((t) => `<p>${esc(t)}</p>`).join('')
const items = (a?: string[]) => (a?.length ? `<ul>${a.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '')
const about = (p: Project) => [p.category, p.client, String(p.year)].filter(Boolean).join(' · ')

function section(p: Project, s: Section): string {
  // tylko obrazki, które są w folderze, tak jak na opublikowanej stronie
  const img = (im: CaseImage) => {
    const src = p.files[im.file]
    if (!src) return ''
    const alt = im.caption ?? im.alt
    const cap = im.caption ? `<figcaption>${esc(im.caption)}</figcaption>` : ''
    return `<figure><img src="${esc(src)}" alt="${esc(alt ? `${p.title}: ${alt}` : p.title)}" loading="lazy">${cap}</figure>`
  }
  const pics = (s.images ?? []).flatMap((im) => ('file' in im ? [im] : 'cycle' in im ? im.cycle : im.stack)).map(img).join('')

  let special = ''
  if (s.poster) {
    const layers = s.poster.layers.map((l) => {
      const note = typeof l.note === 'string' ? [l.note] : l.note
      return `<li><b>${esc(l.title)}</b>${paras(note)}</li>`
    })
    special += `${img({ file: s.poster.file, alt: 'Poster' })}<ol>${layers.join('')}</ol>`
  }
  if (s.compare) special += img(s.compare.before) + img(s.compare.after)
  if (s.morph) special += `${img(s.morph.before)}${items(s.morph.problems)}${img(s.morph.after)}${items(s.morph.solutions)}`
  if (s.device) special += `<p>Video: ${esc(s.device.alt)}</p>`

  const list = items(s.list) + items(s.numbers?.map(([v, t]) => `${v} ${t}`))
  // sekcja, w której brakuje jeszcze wszystkiego poza nagłówkiem, na stronie też się nie pokazuje
  if (!pics && !special && !list && !s.text?.length && !s.outro?.length) return ''
  return `<section><h2>${esc(s.title)}</h2>${s.lead ? `<p>${esc(s.lead)}</p>` : ''}${paras(s.text)}${special}${pics}${list}${paras(s.outro)}</section>`
}

/** Lista projektów z linkami. `root` = droga do strony głównej ('./' albo '../'). */
export function plainList(projects: Project[], root: string): string {
  const li = projects.filter(isReady).map((p) => `<li><a href="${root}${p.slug}/">${esc(p.title)}</a> (${esc(about(p))})<br>${esc(p.summary)}</li>`)
  return `<ul>${li.join('')}</ul>`
}

/** Cały projekt jako zwykły artykuł. */
export function plainCase(p: Project, projects: Project[]): string {
  const facts = [
    ...(p.facts ?? []).map(([k, v]) => `<li>${esc(k)}: ${esc(v)}</li>`),
    ...(p.credits ?? []).map(([name, role]) => `<li>${esc(name)}, ${esc(role)}</li>`),
    ...(p.links ?? []).map(([name, note, url]) => `<li><a href="${esc(url)}">${esc(name)}</a>, ${esc(note)}</li>`),
  ]
  const cover = (p.hero && p.files[p.hero.file]) || p.cover
  return (
    `<article class="plain"><p><a href="../">Kamil Kula, brand identity designer</a></p>` +
    `<h1>${esc(p.title)}</h1><p>${esc(about(p))}</p><p>${esc(p.summary)}</p>` +
    (cover ? `<img src="${esc(cover)}" alt="${esc(p.title)}" loading="lazy">` : '') +
    (facts.length ? `<ul>${facts.join('')}</ul>` : '') +
    ((p.sections ?? []).map((s) => section(p, s)).join('') || paras(p.body)) +
    `<h2>More projects</h2>${plainList(projects.filter((x) => x !== p), '../')}</article>`
  )
}
