// Treść hero (zdanie, opis, przyciski) jako obrazek dla soczewki siatki.
//
// Tekst z HTML rysujemy na niewidocznym canvasie litera po literze, dokładnie tam, gdzie ułożyła je przeglądarka,
// a shader siatki (src/grid/lens.ts) pokazuje go wygiętego. HTML zostaje na miejscu, tylko niewidoczny (.lit w app.css):
// dla czytników ekranu, klawiatury i klikania. Przyciski przesuwamy tam, gdzie naprawdę widać je w soczewce.

import type { HeroPicture, Rect } from '../grid/grid'
import { token } from '../lib/tokens'

const SHARP = 1.25 // zapas rozdzielczości: soczewka miejscami powiększa

export interface HeroLayer {
  /** Rysuje treść od nowa (rozmiar okna, motyw, najechanie na przycisk). */
  draw(): void
}

/**
 * @param root blok z treścią hero (.hx)
 * @param head główne zdanie (nad nim działa lupa pod kursorem)
 * @param show przekazuje obrazek do siatki
 * @param place gdzie na ekranie, po wygięciu, wypada prostokąt z HTML
 */
export function createHeroLayer(root: HTMLElement, head: HTMLElement, show: (p: HeroPicture) => void, place: (r: Rect) => Rect): HeroLayer {
  const canvas = document.createElement('canvas')
  const g = canvas.getContext('2d')!
  const buttons = Array.from(root.querySelectorAll<HTMLElement>('.btn'))

  function text(el: HTMLElement) {
    const range = document.createRange()
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    for (let node = walk.nextNode(); node; node = walk.nextNode()) {
      const cs = getComputedStyle(node.parentElement!)
      g.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
      g.fillStyle = cs.color
      const ascent = g.measureText('Kg').fontBoundingBoxAscent
      const str = node.textContent ?? ''
      for (let i = 0; i < str.length; i++) {
        if (!str[i]!.trim()) continue
        range.setStart(node, i)
        range.setEnd(node, i + 1)
        const r = range.getBoundingClientRect()
        g.fillText(str[i]!, r.left, r.top + ascent)
      }
    }
  }

  function draw() {
    for (const b of buttons) b.style.transform = ''
    const o = root.getBoundingClientRect()
    if (!o.width || !o.height) return
    const pad = 8 // miejsce na obwódkę fokusu
    const box: Rect = { x: o.left - pad, y: o.top - pad, w: o.width + 2 * pad, h: o.height + 2 * pad }
    const k = Math.min((devicePixelRatio || 1) * SHARP, 4096 / box.w, 4096 / box.h)
    canvas.width = Math.round(box.w * k)
    canvas.height = Math.round(box.h * k)
    g.setTransform(k, 0, 0, k, -box.x * k, -box.y * k)
    g.textBaseline = 'alphabetic'

    for (const b of buttons) {
      const cs = getComputedStyle(b), r = b.getBoundingClientRect(), w = parseFloat(cs.borderTopWidth) || 0
      g.beginPath()
      g.roundRect(r.left, r.top, r.width, r.height, parseFloat(cs.borderTopLeftRadius) || 0)
      g.fillStyle = cs.backgroundColor
      g.fill()
      if (w) {
        g.beginPath()
        g.roundRect(r.left + w / 2, r.top + w / 2, r.width - w, r.height - w, parseFloat(cs.borderTopLeftRadius) || 0)
        g.strokeStyle = cs.borderTopColor
        g.lineWidth = w
        g.stroke()
      }
      if (b.matches(':focus-visible')) {
        g.strokeStyle = token('--accent')
        g.lineWidth = 2
        g.strokeRect(r.left - 3, r.top - 3, r.width + 6, r.height + 6)
      }
    }
    text(root)

    const h = head.getBoundingClientRect()
    show({ canvas, box, head: { x: h.left, y: h.top, w: h.width, h: h.height }, ball: (parseFloat(getComputedStyle(head).fontSize) || 60) * 0.62 })

    // klikalne pola: tam, gdzie widać przyciski w soczewce
    for (const b of buttons) {
      const r = b.getBoundingClientRect()
      const to = place({ x: r.left, y: r.top, w: r.width, h: r.height })
      b.style.transformOrigin = '0 0'
      b.style.transform = `translate(${to.x - r.left}px, ${to.y - r.top}px) scale(${to.w / r.width}, ${to.h / r.height})`
    }
  }

  for (const b of buttons) for (const e of ['pointerenter', 'pointerleave', 'focus', 'blur']) b.addEventListener(e, draw)
  root.classList.add('lit')
  return { draw }
}
