// Treść strony (hero, About, Contact) jako obrazek dla soczewki siatki.
//
// Tekst z HTML rysujemy na niewidocznym canvasie litera po literze, dokładnie tam, gdzie ułożyła je przeglądarka,
// a shader siatki (src/grid/lens.ts) pokazuje go wygiętego. HTML zostaje na miejscu, tylko niewidoczny (.lit w app.css):
// dla czytników ekranu, klawiatury, przewijania i klikania. Linki i przyciski przesuwamy tam, gdzie widać je w soczewce.

import type { Picture, Rect } from '../grid/grid'
import { token } from '../lib/tokens'

const SHARP = 1.25 // zapas rozdzielczości: soczewka miejscami powiększa
const MAX = 4096 // największy bok tekstury

export interface Layer {
  /** Rysuje treść od nowa (rozmiar okna, motyw, najechanie na przycisk). */
  draw(): void
  /** Przestawia klikalne pola (po przewinięciu). */
  aim(): void
}

/**
 * @param root warstwa z treścią (#top albo #rest)
 * @param head zdanie, nad którym działa lupa pod kursorem (null = bez lupy)
 * @param show przekazuje obrazek do siatki
 * @param place gdzie w oknie, po wygięciu, wypada prostokąt z HTML
 */
export function createLayer(root: HTMLElement, head: HTMLElement | null, show: (p: Picture) => void, place: (r: Rect) => Rect): Layer {
  const canvas = document.createElement('canvas')
  const g = canvas.getContext('2d')!
  const controls = Array.from(root.querySelectorAll<HTMLElement>('a, button'))
  let spots: { el: HTMLElement; r: Rect }[] = []

  function draw() {
    for (const c of controls) c.style.transform = ''
    // miejsca liczymy względem warstwy, bo sama warstwa może być w ruchu (przejazd, „guma” przy brzegu) albo przewinięta
    const o = root.getBoundingClientRect()
    const dx = root.offsetLeft - o.left, dy = root.offsetTop - o.top + root.scrollTop
    const at = (r: DOMRect): Rect => ({ x: r.left + dx, y: r.top + dy, w: r.width, h: r.height })
    const jobs: (() => void)[] = []
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
    const add = (r: Rect, job: () => void) => {
      x0 = Math.min(x0, r.x)
      y0 = Math.min(y0, r.y)
      x1 = Math.max(x1, r.x + r.w)
      y1 = Math.max(y1, r.y + r.h)
      jobs.push(job)
    }

    // tła, obrysy i linie
    for (const el of root.querySelectorAll<HTMLElement>('*')) {
      const r = at(el.getBoundingClientRect())
      if (!r.w || !r.h) continue
      const cs = getComputedStyle(el), radius = parseFloat(cs.borderTopLeftRadius) || 0
      const top = parseFloat(cs.borderTopWidth) || 0, left = parseFloat(cs.borderLeftWidth) || 0
      const bg = cs.backgroundColor, line = cs.borderTopColor
      if (bg !== 'transparent' && !/,\s*0\)$/.test(bg)) {
        add(r, () => {
          g.beginPath()
          g.roundRect(r.x, r.y, r.w, r.h, radius)
          g.fillStyle = bg
          g.fill()
        })
      }
      if (top && left) {
        add(r, () => {
          g.beginPath()
          g.roundRect(r.x + top / 2, r.y + top / 2, r.w - top, r.h - top, radius)
          g.strokeStyle = line
          g.lineWidth = top
          g.stroke()
        })
      } else if (top) {
        add(r, () => {
          g.fillStyle = line
          g.fillRect(r.x, r.y, r.w, top)
        })
      }
      if (el.matches(':focus-visible')) {
        add(r, () => {
          g.strokeStyle = token('--accent')
          g.lineWidth = 2
          g.strokeRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6)
        })
      }
    }

    // tekst
    const range = document.createRange()
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
    for (let node = walk.nextNode(); node; node = walk.nextNode()) {
      const str = node.textContent ?? ''
      if (!str.trim()) continue
      const cs = getComputedStyle(node.parentElement!)
      const font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`, color = cs.color, upper = cs.textTransform === 'uppercase'
      g.font = font
      const ascent = g.measureText('Kg').fontBoundingBoxAscent
      for (let i = 0; i < str.length; i++) {
        if (!str[i]!.trim()) continue
        range.setStart(node, i)
        range.setEnd(node, i + 1)
        const r = at(range.getBoundingClientRect())
        if (!r.w) continue // schowane, np. link bez adresu
        const ch = upper ? str[i]!.toUpperCase() : str[i]!
        add(r, () => {
          g.font = font
          g.fillStyle = color
          g.fillText(ch, r.x, r.y + ascent)
        })
      }
    }
    if (!jobs.length) return

    const pad = 8 // miejsce na obwódkę fokusu
    const box: Rect = { x: x0 - pad, y: y0 - pad, w: x1 - x0 + 2 * pad, h: y1 - y0 + 2 * pad }
    const k = Math.min((devicePixelRatio || 1) * SHARP, MAX / box.w, MAX / box.h)
    canvas.width = Math.round(box.w * k)
    canvas.height = Math.round(box.h * k)
    g.setTransform(k, 0, 0, k, -box.x * k, -box.y * k)
    g.textBaseline = 'alphabetic'
    for (const job of jobs) job()

    show({ canvas, box, head: head && at(head.getBoundingClientRect()), ball: head ? parseFloat(getComputedStyle(head).fontSize) * 0.62 : 0 })
    spots = controls.map((el) => ({ el, r: at(el.getBoundingClientRect()) })).filter(({ r }) => r.w > 0)
    aim()
  }

  function aim() {
    const scroll = root.scrollTop
    for (const { el, r } of spots) {
      const to = place(r)
      el.style.transform = `translate(${to.x - r.x}px, ${to.y - (r.y - scroll)}px) scale(${to.w / r.w}, ${to.h / r.h})`
    }
  }

  for (const c of controls) for (const e of ['pointerenter', 'pointerleave', 'focus', 'blur']) c.addEventListener(e, draw)
  // zmiana napisu, np. „Copy” → „Copied ✓”
  new MutationObserver(draw).observe(root, { subtree: true, characterData: true, childList: true })
  root.classList.add('lit')
  return { draw, aim }
}
