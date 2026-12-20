// Dyrygent: składa moduły w stronę i pilnuje trybów (hero ↔ siatka), menu, pop-upu projektu i klawiatury.

import { projects } from './data/projects'
import { buildAtlas } from './grid/atlas'
import { createGrid, type Grid } from './grid/grid'
import { createHero } from './hero/ascii'
import { heroImageUrl } from './hero/source'
import { $, loadImage } from './lib/dom'
import { scramble } from './lib/scramble'
import { fonts } from './lib/tokens'
import { createBoot } from './ui/boot'
import { createCase } from './ui/case'
import { createCursor } from './ui/cursor'
import { renderIndeks } from './ui/indeks'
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
  const caseView = createCase($('case'), $('skin'), projects, {
    prev: () => switchTo((caseView.index + n - 1) % n),
    next: () => switchTo((caseView.index + 1) % n),
    close: () => requestClose(),
  })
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
        close: () => requestClose(),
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

  // ===== Menu, pop-up projektu, Indeks =====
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
  // Link do projektu: adres strony + #folder-projektu (np. …/#hotb26).
  // Otwarcie dopisuje wpis do historii, więc przycisk „wstecz” (np. na telefonie) zamyka pop-up.
  const fromHash = () => projects.findIndex((p) => p.slug === decodeURIComponent(location.hash.slice(1)))
  let fromHistory = false // projekt otwiera się z adresu/historii: nie dopisujemy nowego wpisu
  let morph = true // czy pop-up ma wyrosnąć z kafla (nie, gdy otwieramy prosto z ekranu startowego)

  /** Siatka doleciała do kafla i (albo nie ma siatki): pokaż projekt. */
  function showProject(i: number) {
    const slug = `#${projects[i]!.slug}`
    if (caseView.isOpen) {
      caseView.swap(i)
      if (!fromHistory) history.replaceState(history.state, '', slug)
    } else {
      const g = grid
      void caseView.open(i, g && morph ? g.imageRect(i) : null).then(() => {
        if (g && caseView.isOpen) g.visible = false // siatka jest zasłonięta: nie rysujemy jej na próżno
      })
      if (!fromHistory) history.pushState({ case: true }, '', slug)
    }
    fromHistory = false
    morph = true
  }
  /** Poprzedni / następny projekt w otwartym pop-upie (siatka za nim też przelatuje). */
  function switchTo(i: number) {
    if (grid) grid.open(i)
    else showProject(i)
  }
  /** Zamknij pop-up. Jeśli otwarcie dopisało wpis do historii, cofamy się (zamknie go popstate). */
  function requestClose() {
    if (!caseView.isOpen) {
      grid?.unzoom()
      return
    }
    if (history.state?.case) history.back()
    else {
      history.replaceState(null, '', location.pathname + location.search)
      void closeCase()
    }
  }
  async function closeCase() {
    if (!caseView.isOpen) return
    const g = grid && mode === 'grid' ? grid : null
    const i = caseView.index
    if (g) g.visible = true
    await caseView.close(g ? () => g.imageRect(i) : null)
    grid?.unzoom()
  }
  addEventListener('popstate', () => {
    const i = fromHash()
    if (i < 0) void closeCase()
    else if (i !== caseView.index) {
      fromHistory = true
      go(i)
    }
  })

  /** Leć do kafla projektu i i otwórz go. */
  function go(i: number) {
    if (!grid) {
      showProject(i)
      return
    }
    if (mode === 'hero') {
      morph = false
      enterGrid(vw / 2, vh / 2)
    }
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
  // (kiedy pop-up projektu jest otwarty, reszta strony jest wyłączona, więc tych przycisków nie da się wtedy kliknąć)
  $('home').addEventListener('click', () => {
    closeList()
    exitToHero()
  })
  $('ni').addEventListener('click', () => {
    if (listOn()) closeList()
    else openList()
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
      if (caseView.isOpen) requestClose()
      else if (listOn()) closeList()
      return
    }
    if (caseView.isOpen) return // strzałki przewijają pop-up, a nie siatkę za nim
    if (mode === 'hero') {
      const onButton = document.activeElement instanceof HTMLButtonElement
      if (['ArrowDown', 'PageDown', ' '].includes(e.key) && !listOn() && !onButton) {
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

  // wejście z linkiem do projektu (…/#hotb26): od razu otwieramy go
  const linked = fromHash()
  if (linked >= 0) {
    fromHistory = true
    go(linked)
  }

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
