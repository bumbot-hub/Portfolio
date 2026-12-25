// Kafelek z kilkoma grafikami w tym samym miejscu (galeria bento, `cycle` w project.ts).
//
// Mysz: po najechaniu grafiki zmieniają się w pętli, po zjechaniu zostaje ta, która akurat była.
// Dotyk nie ma najeżdżania, więc tam zmieniają się same, dopóki kafelek widać. Zmiana jest od razu, bez przenikania.

import { reducedMotion as red } from '../lib/motion'

const EVERY = 1600 // ms między grafikami po najechaniu
const EVERY_TOUCH = 2600

const touch = matchMedia('(hover: none)')

/** Steruje wszystkimi takimi kafelkami w przewijanym pop-upie `scroller`. */
export function createCycles(scroller: HTMLElement) {
  let timer = 0
  const stop = () => clearInterval(timer)

  function next(x: HTMLElement) {
    if (!x.isConnected) return stop() // pop-up zamknięty albo inny projekt
    if (document.querySelector('dialog[open]')) return // grafika otwarta na cały ekran
    const all = Array.from(x.querySelectorAll<HTMLElement>('.zoom'))
    const at = (all.findIndex((z) => z.classList.contains('on')) + 1) % all.length
    all.forEach((z, i) => z.classList.toggle('on', i === at))
    const cap = x.querySelector('figcaption')
    if (cap) cap.textContent = x.dataset.label!.replace('#', String(at + 1)).replace('@', all[at]!.dataset.cap ?? '')
  }

  function init() {
    stop()
    const all = Array.from(scroller.querySelectorAll<HTMLElement>('.cycle'))
    for (const x of all) {
      x.addEventListener('pointerenter', (e) => {
        if (e.pointerType !== 'mouse') return
        stop()
        next(x)
        timer = window.setInterval(() => next(x), EVERY)
      })
      x.addEventListener('pointerleave', (e) => {
        if (e.pointerType === 'mouse') stop()
      })
    }
    if (!touch.matches || red || !all.length) return
    timer = window.setInterval(() => {
      if (!all[0]!.isConnected) return stop()
      for (const x of all) {
        const r = x.getBoundingClientRect()
        if (r.bottom > 0 && r.top < innerHeight) next(x)
      }
    }, EVERY_TOUCH)
  }

  return { init }
}
