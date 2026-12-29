import { defineConfig } from 'vite'
import { pages } from './pages.ts'

export default defineConfig({
  // Ścieżki względne: zbudowana strona działa pod dowolnym adresem, także w podfolderze
  // (GitHub Pages: bumbot-hub.github.io/Portfolio/), a później pod własną domeną bez zmian.
  base: './',
  // Podstrony projektów (…/hotb26/) i sitemap.xml
  plugins: [pages()],
})
