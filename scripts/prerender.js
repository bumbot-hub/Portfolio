// Prerendering: każda trasa → statyczny HTML z pełną treścią (dla wyszukiwarek, podglądów linków
// i szybszego pierwszego wyświetlenia). Uruchamiany po obu buildach Vite (patrz package.json):
//   1. vite build                      → dist/ (aplikacja dla przeglądarki + szablon dist/index.html)
//   2. vite build --ssr …              → dist-ssr/entry-server.js (ta sama aplikacja do renderu w Node)
//   3. node scripts/prerender.js       → dist/<trasa>/index.html dla każdej trasy + dist/404.html
// W przeglądarce React „ożywia” gotowy HTML (hydrateRoot w src/main.jsx), a animacje GSAP
// startują dopiero tam — w useEffect / useLayoutEffect, których render na serwerze nie uruchamia.
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const DIST = resolve('dist')
const SSR_ENTRY = resolve('dist-ssr/entry-server.js')

const template = readFileSync(join(DIST, 'index.html'), 'utf-8')
const { render, routes, site } = await import(pathToFileURL(SSR_ENTRY).href)

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

// Podmienia zawartość meta / title w szablonie (szablon ma je po jednym razie).
function withMeta(html, { title, description, url }) {
    return html
        .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
        .replace(/(<meta name="description" content=")[^"]*(")/, `$1${esc(description)}$2`)
        .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${esc(title)}$2`)
        .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${esc(description)}$2`)
        .replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${url}$2`)
        .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`)
}

const ROOT = '<div id="root"></div>'
if (!template.includes(ROOT)) throw new Error(`Brak ${ROOT} w dist/index.html`)

// 404.html dla GitHub Pages: pusty #root (bez treści strony głównej) — aplikacja renderuje się
// od zera pod dowolnym adresem i sama pokazuje właściwą podstronę albo „404”.
writeFileSync(join(DIST, '404.html'), template)
console.log('✓ dist/404.html (SPA fallback)')

for (const route of routes) {
    const appHtml = await render(route.path)
    const url = `${site}${route.path.slice(1)}${route.path === '/' ? '' : '/'}`
    const html = withMeta(template, { ...route, url }).replace(ROOT, `<div id="root">${appHtml}</div>`)
    const file = route.path === '/' ? join(DIST, 'index.html') : join(DIST, route.path.slice(1), 'index.html')
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, html)
    console.log(`✓ ${route.path.padEnd(28)} → ${file.slice(DIST.length + 1).replaceAll('\\', '/')}  (${Math.round(appHtml.length / 1024)} KB)`)
}

rmSync(resolve('dist-ssr'), { recursive: true, force: true })   // paczka serwerowa niepotrzebna po buildzie
