// Dyrygent: składa moduły w stronę i pilnuje trybów (hero ↔ siatka), menu, panelu i klawiatury.

import { projects } from './data/projects'
import { buildAtlas } from './grid/atlas'
import { createGrid, type Grid } from './grid/grid'
import { createHero } from './hero/ascii'
import { heroImageUrl } from './hero/source'
import { $, loadImage } from './lib/dom'
import { scramble } from './lib/scramble'
import { fonts } from './lib/tokens'
import { createBoot } from './ui/boot'
import { createCursor } from './ui/cursor'
import { renderIndeks } from './ui/indeks'
import { createPanel } from './ui/panel'
import { createReadout } from './ui/readout'
import { createRuler } from './ui/ruler'

type Mode = 'hero' | 'grid'

/** Czeka na fonty (potrzebne do rysowania podpisów na canvasie), ale najwyżej 2,5 s. */
function fontsReady() {
  const f = fonts()
  const load = Promise.all([`600 28px ${f.sans}`, `500 20px ${f.mono}`].map((spec) => document.fonts.load(spec).catch(() => [])))
  return Promise.race([load, new Promise((r) => setTimeout(r, 2500))])
}

const dprNow = () => Math.min(devicePixelRatio || 1, 1.75)

export async function start(): Promise<void> {
  if (!projects.length) throw new Error('Brak projektów: dodaj folder w src/content/projects (instrukcja w src/content/README.md)')

  createCursor($('cursor'))
  $('ni').querySelector('.n')!.textContent = String(projects.length)
  const boot = createBoot($('boot'), $('bp'))
  await fontsReady()

  const canvas = $<HTMLCanvasElement>('gl')
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false })
  const maxTex = gl ? Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE) as number) : 2048
  const [atlas, heroImg] = await Promise.all([
    buildAtlas(projects, maxTex, (p) => boot.progress(p * 0.9)),
    heroImageUrl ? loadImage(heroImageUrl) : Promise.resolve(null),
  ])

  let vw = innerWidth, vh = innerHeight, dpr = dprNow()
  let mode: Mode = 'hero'
  const n = projects.length
  const heroEl = $('hero'), list = $('list'), hint = $('hint')

  const readout = createReadout(projects)
  const ruler = createRuler($<HTMLCanvasElement>('rl'))
  const panel = createPanel($('panel'), () => closePanel())
  const hero = createHero($<HTMLCanvasElement>('ascii'), heroEl, (x, y) => enterGrid(x, y))
  hero.setImage(heroImg)

  let grid: Grid | null = null
  try {
    if (gl) {
      grid = createGrid(canvas, gl, projects, atlas, {
        open: (i) => {
          showProject(i)
          hideHint()
        },
        close: () => closePanel(),
        focus: (i) => readout.focus(i),
        hover: (i, x, y) => readout.hover(i, x, y),
        interact: () => hideHint(),
      })
    }
  } catch (err) {
    console.error(err)
    grid = null
  }
  if (!grid) {
    canvas.style.display = 'none'
    $('ln').textContent = 'Your browser does not support WebGL, so here is the project list.'
  }

  // ===== Menu, panel, Indeks =====
  function hideHint() {
    hint.classList.add('off')
  }
  const listOn = () => list.classList.contains('on')
  function openList() {
    list.classList.add('on')
    $('ni').setAttribute('aria-current', 'true')
  }
  function closeList() {
    if (!listOn()) return
    list.classList.remove('on')
    $('ni').setAttribute('aria-current', 'false')
  }
  function closePanel() {
    panel.close()
    grid?.unzoom()
  }
  function showProject(i: number) {
    const p = projects[i]
    if (!p) return
    panel.project(p, { prev: () => go((i + n - 1) % n), next: () => go((i + 1) % n) })
  }
  /** Leć do kafla projektu i i otwórz panel. */
  function go(i: number) {
    if (!grid) {
      showProject(i)
      return
    }
    if (mode === 'hero') enterGrid(vw / 2, vh / 2)
    grid.open(i)
  }

  // ===== Tryby: hero ↔ siatka =====
  function enterGrid(x?: number, y?: number) {
    if (mode === 'grid' || hero.transitioning) return
    if (!grid) {
      openList()
      return
    }
    const g = grid
    mode = 'grid'
    hero.active = false
    document.body.classList.remove('hero')
    g.release()
    g.visible = true
    const cx = x ?? (hero.cursor.x < 0 ? vw / 2 : hero.cursor.x)
    const cy = y ?? (hero.cursor.y < 0 ? vh / 2 : hero.cursor.y)
    hero.transition(1, cx, cy, () => {
      heroEl.classList.add('gone')
      g.interactive = true
    })
  }
  function exitToHero() {
    if (mode === 'hero' || hero.transitioning || !grid) return
    const g = grid
    closeList()
    closePanel()
    mode = 'hero'
    hero.active = true
    document.body.classList.add('hero')
    heroEl.classList.remove('gone')
    g.interactive = false
    hero.transition(-1, vw / 2, vh / 2, () => {
      g.hold()
      g.visible = false
    })
  }

  // ===== Zdarzenia =====
  $('home').addEventListener('click', () => {
    closeList()
    closePanel()
    exitToHero()
  })
  $('ni').addEventListener('click', () => {
    if (listOn()) closeList()
    else {
      closePanel()
      openList()
    }
  })
  $('enter').addEventListener('click', (e) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
    enterGrid(r.left + r.width / 2, r.top + r.height / 2)
  })
  document.querySelectorAll<HTMLElement>('.hb:not(:disabled)').forEach((b) => {
    const label = b.querySelector<HTMLElement>('.lb')
    if (!label) return
    b.addEventListener('pointerenter', () => scramble(label))
    b.addEventListener('focus', () => scramble(label))
  })
  renderIndeks($('rows'), projects, atlas.thumbs, (i) => {
    closeList()
    go(i)
  })

  const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (listOn()) closeList()
      else closePanel()
      return
    }
    if (mode === 'hero') {
      const onButton = document.activeElement instanceof HTMLButtonElement
      if (['ArrowDown', 'PageDown', ' '].includes(e.key) && !listOn() && !panel.isOpen && !onButton) {
        e.preventDefault()
        enterGrid(vw / 2, vh / 2)
      }
      return
    }
    const dir = ARROWS[e.key]
    if (dir && grid && !listOn()) {
      e.preventDefault()
      grid.nudge(dir[0], dir[1])
    }
  })

  const resize = () => {
    vw = innerWidth
    vh = innerHeight
    dpr = dprNow()
    grid?.resize(vw, vh, dpr)
    hero.resize(vw, vh, dpr)
    ruler.resize(vw, vh, dpr)
  }
  addEventListener('resize', resize)
  resize()
  readout.focus(0)

  // ===== Jedna pętla animacji dla wszystkiego =====
  const loop = (now: number) => {
    hero.frame(now)
    grid?.frame(now)
    ruler.draw({ hero: mode === 'hero' && !hero.transitioning, cursorX: hero.cursor.x, radius: hero.cursor.r, cam: grid?.cam ?? null })
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
  boot.done()
}
