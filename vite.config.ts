import { defineConfig } from 'vite'

export default defineConfig({
  // Ścieżki względne: zbudowana strona działa pod dowolnym adresem, także w podfolderze
  // (GitHub Pages: bumbot-hub.github.io/Portfolio/), a później pod własną domeną bez zmian.
  // Strona nie ma podstron z własnym adresem (projekty to #nazwa), więc to wystarcza.
  base: './',
})
