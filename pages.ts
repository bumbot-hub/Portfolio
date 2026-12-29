// Wtyczka Vite: przy budowaniu robi z index.html osobną podstronę dla każdego projektu (dist/hotb26/index.html…)
// i mapę strony dla wyszukiwarek (dist/sitemap.xml). Nowy folder w src/content/projects dostaje podstronę sam.
import { runnerImport, type Plugin } from 'vite'
import { isReady, plainCase, plainList } from './src/data/plain.ts'
import type { Project } from './src/data/types'
import { esc } from './src/lib/dom.ts'

/** Adres opublikowanej strony. Po przejściu na własną domenę zmień go tutaj. */
const SITE = 'https://bumbot-hub.github.io/Portfolio/'

/** Podmienia dokładnie jedno miejsce w HTML; gdy go nie ma, budowanie się zatrzymuje, zamiast po cichu wypuścić złą stronę. */
function put(html: string, find: RegExp, value: string) {
  if (!find.test(html)) throw new Error(`[pages] w index.html brakuje: ${find}`)
  return html.replace(find, () => value)
}

export function pages(): Plugin {
  return {
    name: 'project-pages',
    apply: 'build',
    generateBundle: {
      order: 'post',
      async handler(_, bundle) {
        const index = bundle['index.html']
        if (index?.type !== 'asset') throw new Error('[pages] brak zbudowanego index.html')
        const html = String(index.source)

        // plik źródłowy → nazwa po zbudowaniu, np. 'src/content/projects/hotb26/cover.webp' → 'assets/cover-51XEyOzs.webp'
        const built = new Map<string, string>()
        for (const f of Object.values(bundle)) {
          if (f.type === 'asset') for (const from of f.originalFileNames) built.set(from.replaceAll('\\', '/'), f.fileName)
        }
        const url = (slug: string, file: string) => {
          const name = built.get(`src/content/projects/${slug}/${file}`)
          return name ? `../${name}` : ''
        }

        const { module } = await runnerImport<{ projects: Project[] }>('/src/data/projects.ts', { configFile: false, logLevel: 'error' })
        const projects = module.projects.map((p) => ({
          ...p,
          cover: p.cover && url(p.slug, p.cover.split('?')[0]!.split('/').at(-1)!),
          files: Object.fromEntries(Object.keys(p.files).map((file) => [file, url(p.slug, file)])),
        }))

        const siteTitle = /<title>(.*?)<\/title>/.exec(html)?.[1] ?? ''
        const canonical = (path: string) => `<link rel="canonical" href="${SITE}${path}" />`

        for (const p of projects) {
          let page = html.replace(/(href|src)="\.\//g, '$1="../')
          page = put(page, /<title>.*?<\/title>/, `<title>${esc(p.title)} — Kamil Kula</title>\n    <meta name="site-title" content="${siteTitle}" />`)
          page = put(page, /<meta name="description"[^>]*>/, `<meta name="description" content="${esc(p.summary)}" />`)
          page = put(page, /<\/head>/, `  ${isReady(p) ? canonical(`${p.slug}/`) : '<meta name="robots" content="noindex" />'}\n  </head>`)
          page = put(page, /<body>/, `<body>\n    ${plainCase(p, projects)}`)
          this.emitFile({ type: 'asset', fileName: `${p.slug}/index.html`, source: page })
        }

        index.source = put(
          put(html, /<\/head>/, `  ${canonical('')}\n  </head>`),
          /<!-- projekty -->/,
          `<div class="plain">${plainList(projects, './')}</div>`,
        )

        const urls = ['', ...projects.filter(isReady).map((p) => `${p.slug}/`)]
        this.emitFile({
          type: 'asset',
          fileName: 'sitemap.xml',
          source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${SITE}${u}</loc></url>`).join('\n')}\n</urlset>\n`,
        })
      },
    },
  }
}
