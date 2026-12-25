// Przełącznik motywu: ciemny (domyślny) i jasny. Kolory jasnego są w src/styles/theme-light.css.
// Wybór zapisuje się w przeglądarce; skrypt w index.html ustawia go przed pierwszym rysowaniem strony.

import { $ } from '../lib/dom'
import { token } from '../lib/tokens'

const root = document.documentElement

export const isLight = (): boolean => root.dataset.theme === 'light'

/** `changed` dostaje znać po zmianie: siatka, linijka i napis w hero to canvasy, więc rysują się od nowa. */
export function createTheme(changed: () => void) {
  const btn = $<HTMLButtonElement>('theme')
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  const show = () => {
    btn.setAttribute('aria-checked', String(isLight()))
    if (meta) meta.content = token('--bg')
  }
  btn.addEventListener('click', () => {
    if (isLight()) delete root.dataset.theme
    else root.dataset.theme = 'light'
    try {
      localStorage.setItem('theme', isLight() ? 'light' : 'dark')
    } catch {
      // bez dostępu do pamięci przeglądarki motyw działa do odświeżenia strony
    }
    show()
    changed()
  })
  show()
}
