// Film w ramce urządzenia (sekcja z `device` w project.ts), np. przejście przez aplikację na MacBooku.
//
// Film leży pod grafiką urządzenia, która w miejscu ekranu jest przezroczysta. Bez dźwięku i w pętli; gra tylko wtedy,
// gdy go widać. Klik zatrzymuje i wznawia. Przy „mniej ruchu” w systemie czeka na klik.

import type { Device } from '../data/types'
import { esc } from '../lib/dom'
import { reducedMotion as red } from '../lib/motion'

/** HTML ramki z filmem. Bez któregoś z plików: plansza z nazwą w `npm run dev`, a na stronie nic. */
export function deviceHtml(d: Device, files: Record<string, string>, title: string) {
  const frame = files[d.frame]
  const video = files[d.video]
  const poster = d.poster ? files[d.poster] : undefined
  const used = [frame, video, poster].filter((s): s is string => !!s)
  if (!frame || !video) {
    const miss = [!frame && d.frame, !video && d.video].filter(Boolean).join(', ')
    return { html: import.meta.env.DEV ? `<figure class="miss"><div>${esc(miss)}</div></figure>` : '', used }
  }
  const [l, t, w, h] = d.screen
  const html =
    `<figure class="dev">` +
    `<button class="dev-play" aria-label="${esc(`${title}: ${d.alt}. Play or pause`)}" aria-pressed="false">` +
    `<video src="${esc(video)}"${poster ? ` poster="${esc(poster)}"` : ''} style="left:${l}%;top:${t}%;width:${w}%;height:${h}%" muted loop playsinline preload="none"></video>` +
    `<img src="${esc(frame)}" alt="" decoding="async"><i class="dev-icon"></i></button></figure>`
  return { html, used }
}

/** Ożywia filmy w pop-upie `scroller`. Wołaj init() po każdym wstawieniu nowej treści. */
export function createDevices(scroller: HTMLElement) {
  let seen: IntersectionObserver | null = null

  function init() {
    seen?.disconnect()
    const all = Array.from(scroller.querySelectorAll<HTMLElement>('.dev-play'))
    if (!all.length) return
    const stopped = new WeakSet<Element>() // zatrzymane klikiem: nie ruszają same po powrocie na ekran
    if (red) all.forEach((x) => stopped.add(x))
    const video = (x: Element) => x.querySelector('video')!
    // przeglądarka może odmówić odtwarzania (np. oszczędzanie baterii); wtedy zostaje klatka i ikona
    const play = (x: Element) => void video(x).play().catch(() => undefined)

    for (const x of all) {
      const v = video(x)
      v.muted = true // atrybut wstawiony przez innerHTML nie zawsze wystarcza do samoczynnego startu
      for (const type of ['play', 'pause'] as const) {
        v.addEventListener(type, () => x.setAttribute('aria-pressed', String(!v.paused)))
      }
      x.addEventListener('click', () => {
        if (v.paused) {
          stopped.delete(x)
          play(x)
        } else {
          stopped.add(x)
          v.pause()
        }
      })
      x.classList.toggle('stopped', stopped.has(x))
      v.addEventListener('play', () => x.classList.remove('stopped'))
      v.addEventListener('pause', () => x.classList.toggle('stopped', stopped.has(x)))
    }
    seen = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) video(e.target).pause()
          else if (!stopped.has(e.target)) play(e.target)
        }
      },
      { root: scroller, threshold: 0.35 },
    )
    all.forEach((x) => seen!.observe(x))
  }

  return { init }
}
