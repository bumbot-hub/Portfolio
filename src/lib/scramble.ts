import { reducedMotion } from './motion'

export const GLYPHS = '#/\\<>_+*=%&01'

const timers = new WeakMap<HTMLElement, number>()

/**
 * Efekt „dekodowania” napisu: litery losują się i po kolei wskakują na miejsce.
 * Bez podanego tekstu bierze oryginalny napis elementu (zapamiętany przy pierwszym wywołaniu).
 */
export function scramble(el: HTMLElement, text?: string): void {
  const target = text ?? el.dataset.text ?? el.textContent ?? ''
  el.dataset.text = target
  clearInterval(timers.get(el))
  if (reducedMotion) {
    el.textContent = target
    return
  }
  const chars = [...target]
  let f = 0
  const id = window.setInterval(() => {
    f++
    el.textContent = chars
      .map((c, i) => (c === ' ' || i < f / 2 ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0]))
      .join('')
    if (f / 2 >= chars.length) {
      clearInterval(id)
      el.textContent = target
    }
  }, 28)
  timers.set(el, id)
}
