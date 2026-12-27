import type { Project, ProjectMeta } from './types'

// Vite przy budowaniu zamienia te wywołania na zwykłe importy wszystkich pasujących plików.
// Dzięki temu dodanie projektu = nowy folder w src/content/projects, bez ruszania kodu.
const metas = import.meta.glob<ProjectMeta>('/src/content/projects/*/project.ts', {
  eager: true,
  import: 'project',
})
const files = import.meta.glob<string>('/src/content/projects/*/*.{jpg,jpeg,png,webp,avif,svg,mp4}', {
  eager: true,
  query: '?url',
  import: 'default',
})

/** '/src/content/projects/pasmo/cover.jpg' → { slug: 'pasmo', file: 'cover.jpg' } */
function split(path: string) {
  const seg = path.split('/')
  return { slug: seg.at(-2) ?? '', file: seg.at(-1) ?? '' }
}

function load(): Project[] {
  const media = new Map<string, { cover: string | null; gallery: [file: string, url: string][] }>()
  for (const [path, url] of Object.entries(files)) {
    const { slug, file } = split(path)
    const m = media.get(slug) ?? { cover: null, gallery: [] }
    if (/^cover\./i.test(file)) m.cover = url
    else m.gallery.push([file, url])
    media.set(slug, m)
  }

  const missing: string[] = []
  const list = Object.entries(metas).map(([path, meta]): Project => {
    const { slug } = split(path)
    const m = media.get(slug)
    if (!m?.cover) missing.push(slug)
    const sorted = (m?.gallery ?? []).sort((a, b) => a[0].localeCompare(b[0], 'pl', { numeric: true }))
    return {
      ...meta,
      slug,
      cover: m?.cover ?? null,
      gallery: sorted.filter(([file]) => !/\.mp4$/i.test(file)).map(([, url]) => url), // filmy tylko w `device`
      files: Object.fromEntries(sorted),
    }
  })

  if (missing.length && import.meta.env.DEV) {
    console.info(`[projekty] bez okładki, pokazuję kolorowy kafel: ${missing.join(', ')}`)
  }

  // najpierw ręczna kolejność (order), potem od najnowszego, potem alfabetycznie
  return list.sort(
    (a, b) =>
      (a.order ?? Infinity) - (b.order ?? Infinity) ||
      b.year - a.year ||
      a.title.localeCompare(b.title, 'pl'),
  )
}

export const projects: Project[] = load()
