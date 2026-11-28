import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Domyślnie base = '/' (Vercel / Netlify / Cloudflare Pages / własna domena).
// Dla GitHub Pages (bumbot-hub.github.io/Portfolio/) użyj `npm run deploy:gh`,
// który buduje z --base=/Portfolio/.
//
// SITE_ORIGIN — domena strony, potrzebna do pełnych adresów w og:image / og:url / canonical
// (LinkedIn, Messenger itp. nie rozumieją ścieżek względnych). Pełny adres = SITE_ORIGIN + base.
// Przy innym hostingu ustaw zmienną środowiskową, np. SITE_ORIGIN=https://kamilkula.pl npm run build
const SITE_ORIGIN = (process.env.SITE_ORIGIN ?? 'https://bumbot-hub.github.io').replace(/\/$/, '')

// %SITE_URL% w index.html → pełny adres strony z base, np. https://bumbot-hub.github.io/Portfolio/
function siteUrl() {
  let base = '/'
  return {
    name: 'site-url',
    configResolved(config) { base = config.base },
    transformIndexHtml: { order: 'pre', handler: (html) => html.replaceAll('%SITE_URL%', `${SITE_ORIGIN}${base}`) },
  }
}

export default defineConfig({
  plugins: [react(), siteUrl()],
  define: { __SITE_ORIGIN__: JSON.stringify(SITE_ORIGIN) },
  // GSAP dołączany do paczki serwerowej (prerender) — bez tego Node próbuje ładować jego pliki osobno
  ssr: { noExternal: ['gsap'] },
})
