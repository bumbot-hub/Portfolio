// Suwak „przed i po” w case study (sekcja z `compare` w project.ts).
//
// Oba obrazki leżą na sobie: „przed” na spodzie, „po” na wierzchu, przycięte od lewej do pozycji suwaka (--pos).
// Sterowanie to zwykły, niewidoczny <input type="range"> na całej grafice: działa myszą, palcem i klawiaturą (strzałki).
// Gdy suwak pierwszy raz pojawi się na ekranie, sam przejeżdża w obie strony, żeby było widać, że da się go przesuwać.

import type { Compare } from '../data/types'
import { easeInOut } from '../grid/math'
import { esc } from '../lib/dom'
import { reducedMotion as red } from '../lib/motion'

/** HTML suwaka. Brakujący plik podczas pracy (npm run dev) to plansza z nazwą pliku, a suwak dalej działa; na stronie sekcja znika. */
export function compareHtml(c: Compare, files: Record<string, string>, title: string) {
  const a = files[c.before.file]
  const b = files[c.after.file]
  const capA = c.before.caption ?? 'Before'
  const capB = c.after.caption ?? 'After'
  const used = [a, b].filter((s): s is string => !!s)
  if ((!a || !b) && !import.meta.env.DEV) return { html: '', used }

  const pic = (src: string | undefined, file: string, cap: string, cls = '') =>
    src
      ? `<img${cls ? ` class="${cls}"` : ''} src="${esc(src)}" alt="${esc(`${title}: ${cap}`)}" loading="lazy" decoding="async">`
      : `<div class="cmp-ph${cls ? ` ${cls}` : ''}">${esc(file)}</div>`

  const html =
    `<figure class="cmp" style="--pos:50%">` +
    pic(a, c.before.file, capA, 'cmp-a') +
    `<div class="cmp-b">${pic(b, c.after.file, capB)}</div>` +
    `<span class="cmp-tag cmp-tag-a" aria-hidden="true">${esc(capA)}</span>` +
    `<span class="cmp-tag cmp-tag-b" aria-hidden="true">${esc(capB)}</span>` +
    `<span class="cmp-bar" aria-hidden="true"><span class="cmp-knob"></span></span>` +
    `<input type="range" min="0" max="100" step="1" value="50" aria-label="${esc(`${capA} and ${capB}: slide to compare`)}">` +
    `</figure>`
  return { html, used }
}

/** Ożywia wszystkie suwaki w pop-upie `scroller`. Wołaj init() po każdym wstawieniu nowej treści. */
export function createCompares(scroller: HTMLElement) {
  let seen: IntersectionObserver | null = null

  const set = (x: HTMLElement, v: number) => x.style.setProperty('--pos', `${v}%`)

  /** Podpowiedź ruchem: 50 → 30 → 70 → 50. Przerywa ją pierwszy dotyk albo klawisz. */
  function hint(x: HTMLElement, input: HTMLInputElement) {
    const keys = [50, 30, 70, 50]
    const dur = 2000
    let stop = false
    const cancel = () => (stop = true)
    input.addEventListener('pointerdown', cancel, { once: true })
    input.addEventListener('keydown', cancel, { once: true })
    let t0 = -1
    const step = (now: number) => {
      if (stop || !x.isConnected) return
      if (t0 < 0) t0 = now
      const t = Math.min(1, (now - t0) / dur) * (keys.length - 1)
      const i = Math.min(keys.length - 2, Math.floor(t))
      const v = keys[i]! + (keys[i + 1]! - keys[i]!) * easeInOut(t - i)
      input.value = String(v)
      set(x, v)
      if (t < keys.length - 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }

  function init() {
    seen?.disconnect()
    const all = Array.from(scroller.querySelectorAll<HTMLElement>('.cmp'))
    for (const x of all) {
      const input = x.querySelector('input')!
      input.addEventListener('input', () => set(x, Number(input.value)))
    }
    if (red || !all.length) return
    seen = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue
          seen?.unobserve(e.target)
          hint(e.target as HTMLElement, e.target.querySelector('input')!)
        }
      },
      { root: scroller, threshold: 0.6 },
    )
    all.forEach((x) => seen!.observe(x))
  }

  return { init }
}
