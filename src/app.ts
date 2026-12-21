// Dyrygent: składa moduły w stronę i pilnuje trybów. Strona ma trzy warstwy jedna na drugiej:
//   hero (imię z soczewką) → Work (siatka albo lista na cały ekran) → reszta (About, Contact, stopka).
// Z hero do reszty przechodzi się „dziurą” soczewki, która otwiera się od kursora; Work i reszta
// przesuwają się jak zwykła strona. W Work kółko przesuwa projekty, a przepchnięcie kamery za górny
// brzeg wraca do hero, za dolny prowadzi do About. Z góry About kółkiem w górę wraca się do Work.
// Tu jest też pop-up projektu z linkami #projekt, pasek u góry i klawiatura.

import { projects } from './data/projects'
import { buildAtlas, buildRows } from './grid/atlas'
import { createGrid, type Grid, type Rect, type View } from './grid/grid'
import { easeInOut } from './grid/math'
import { createNameLens, type NameLens } from './hero/name-lens'
import { $ } from './lib/dom'
import { reducedMotion as red } from './lib/motion'
import { scramble } from './lib/scramble'
import { fonts } from './lib/tokens'
import { createCase } from './ui/case'
import { createCursor } from './ui/cursor'
import { createList } from './ui/list'
import { createTag } from './ui/readout'
import { createRuler } from './ui/ruler'

type Mode = 'hero' | 'work' | 'rest'
type Point = { x: number; y: number }

/** Na wąskim ekranie Work startuje od listy (w siatce podpisy kafli są tam za małe). */
const narrow = matchMedia('(max-width: 820px)')
/** Wiersze listy w układzie szerokim (rok osobno) albo wąskim. */
const wideRows = () => innerWidth >= 760

/** Czeka na fonty (potrzebne do rysowania na canvasie), ale najwyżej 2,5 s. */
function fontsReady() {
  const f = fonts()
  const load = Promise.all([`600 28px ${f.sans}`, `500 20px ${f.mono}`].map((spec) => document.fonts.load(spec).catch(() => [])))
  return Promise.race([load, new Promise((r) => setTimeout(r, 2500))])
}

const dprNow = () => Math.min(devicePixelRatio || 1, 1.75)

/** Czy prostokąt choć trochę widać w oknie. */
const inView = (r: Rect) => r.y + r.h > 0 && r.y < innerHeight && r.x + r.w > 0 && r.x < innerWidth

/** Kółko w pikselach (Firefox potrafi podawać je w liniach albo stronach). */
const wheelPx = (e: WheelEvent) => e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1)

/** Animacja w ms: step dostaje postęp 0–1. Przy ograniczeniu ruchu od razu koniec. */
function tween(ms: number, step: (t: number) => void): Promise<void> {
  return new Promise((resolve) => {
    if (red) {
      step(1)
      resolve()
      return
    }
    const t0 = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / ms)
      step(t)
      if (t < 1) requestAnimationFrame(tick)
      else resolve()
    }
    requestAnimationFrame(tick)
  })
}

// ===== Podpowiedź „przepchnij dalej” (↑ Home / ↓ About / ↑ Work) =====
function createPull() {
  const el = { up: $('pull-up'), dn: $('pull-dn') }
  return {
    label(up: string, dn: string) {
      el.up.querySelector('b')!.textContent = up
      el.dn.querySelector('b')!.textContent = dn
    },
    set(dir: -1 | 1, p: number) {
      ;(dir < 0 ? el.up : el.dn).style.setProperty('--p', p.toFixed(3))
    },
    clear() {
      el.up.style.setProperty('--p', '0')
      el.dn.style.setProperty('--p', '0')
    },
  }
}

/**
 * Zwykły przewijany element (reszta strony, lista bez WebGL): kiedy stoi na górze albo na dole,
 * a kółko albo palec dalej pcha w tę stronę, po chwili przechodzimy do sąsiedniej sekcji.
 */
function edgeScroll(el: HTMLElement, up: (() => void) | null, down: (() => void) | null, show: (dir: -1 | 1, p: number) => void) {
  const LIMIT = 220 // ile kółka (px) za brzegiem
  const SWIPE = 110 // ile palca (px) za brzegiem
  let push = 0, dir: -1 | 0 | 1 = 0, timer = 0
  const atTop = () => el.scrollTop <= 0
  const atBottom = () => el.scrollTop + el.clientHeight >= el.scrollHeight - 1
  function view(d: -1 | 1, p: number) {
    show(d, p)
    el.style.translate = p > 0 ? `0 ${(d < 0 ? 1 : -1) * p * 36}px` : '' // lekki „gumowy” odjazd
  }
  function reset() {
    if (dir) view(dir, 0)
    push = 0
    dir = 0
  }
  function fire(d: -1 | 1) {
    reset()
    ;(d < 0 ? up : down)?.()
  }

  // palec: pociągnięcie w dół na samej górze albo w górę na samym dole
  let y0 = 0, top0 = false, bottom0 = false, armed: -1 | 0 | 1 = 0
  el.addEventListener('touchstart', (e) => {
    y0 = e.touches[0]?.clientY ?? 0
    top0 = atTop()
    bottom0 = atBottom()
    armed = 0
  }, { passive: true })
  el.addEventListener('touchmove', (e) => {
    const dy = (e.touches[0]?.clientY ?? 0) - y0
    if (up && top0 && atTop() && dy > 0) {
      dir = -1
      view(-1, Math.min(1, dy / SWIPE))
      armed = dy > SWIPE ? -1 : 0
    } else if (down && bottom0 && atBottom() && dy < 0) {
      dir = 1
      view(1, Math.min(1, -dy / SWIPE))
      armed = -dy > SWIPE ? 1 : 0
    } else if (dir) reset()
  }, { passive: true })
  el.addEventListener('touchend', () => {
    if (armed) fire(armed)
    else reset()
    armed = 0
  })

  return {
    /** Zwraca true, jeśli kółko pchało za brzeg (wtedy strona się nie przewija). */
    wheel(e: WheelEvent): boolean {
      const dy = wheelPx(e)
      clearTimeout(timer)
      timer = window.setTimeout(reset, 260)
      const d: -1 | 0 | 1 = dy < 0 && up && atTop() ? -1 : dy > 0 && down && atBottom() ? 1 : 0
      if (!d) {
        reset()
        return false
      }
      e.preventDefault()
      if (dir !== d) reset()
      dir = d
      push += Math.abs(dy)
      view(d, Math.min(1, push / LIMIT))
      if (push >= LIMIT) fire(d)
      return true
    },
  }
}

// ===== Pasek u góry =====
function setupBar() {
  document.querySelectorAll<HTMLElement>('.hb').forEach((b) => {
    const label = b.querySelector<HTMLElement>('.lb')
    if (!label) return
    b.addEventListener('pointerenter', () => scramble(label))
    b.addEventListener('focus', () => scramble(label))
  })
}

// ===== Kontakt: kopiowanie maila =====
function setupContact() {
  const btn = $<HTMLButtonElement>('copy')
  let timer = 0
  btn.addEventListener('click', async () => {
    const text = btn.dataset.copy ?? ''
    try {
      await navigator.clipboard.writeText(text)
      btn.textContent = 'Copied ✓'
    } catch {
      // bez dostępu do schowka: zaznaczamy adres, żeby dało się go skopiować ręcznie
      getSelection()?.selectAllChildren($('em'))
      btn.textContent = 'Press Ctrl+C'
    }
    clearTimeout(timer)
    timer = window.setTimeout(() => (btn.textContent = 'Copy'), 1800)
  })
}

export async function start(): Promise<void> {
  if (!projects.length) throw new Error('Brak projektów: dodaj folder w src/content/projects (instrukcja w src/content/README.md)')

  createCursor($('cursor'))
  $('count').textContent = String(projects.length).padStart(2, '0')
  setupBar()
  setupContact()
  await fontsReady()

  let nameLens: NameLens | null = null
  try {
    nameLens = createNameLens($('hn'))
  } catch (err) {
    console.error(err)
  }
  if (nameLens) {
    const nl = nameLens
    new ResizeObserver(() => nl.layout()).observe($('hn'))
  }

  const heroEl = $('top'), workEl = $('work'), restEl = $('rest'), ring = $('ring')
  const canvas = $<HTMLCanvasElement>('gl'), stage = $('stage'), rowsEl = $('rows'), hint = $('hint')
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false })
  const maxTex = gl ? Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE) as number) : 2048
  const atlas = await buildAtlas(projects, maxTex)
  let rows = buildRows(projects, atlas.images, wideRows(), maxTex)

  const n = projects.length
  const tag = createTag(projects)
  const pullUI = createPull()
  const ruler = createRuler($<HTMLCanvasElement>('rl'))
  const caseView = createCase($('case'), $('skin'), projects, {
    prev: () => switchTo((caseView.index + n - 1) % n),
    next: () => switchTo((caseView.index + 1) % n),
    close: () => requestClose(),
  })

  let grid: Grid | null = null
  try {
    if (gl) {
      grid = createGrid(canvas, gl, projects, atlas, rows, {
        open: (i) => showProject(i),
        close: () => requestClose(),
        hover: (i, x, y) => tag.hover(i, x, y),
        interact: () => hint.classList.add('off'),
        exit: (dir) => void goTo(dir < 0 ? 'hero' : 'rest'),
        pull: (dir, p) => pullUI.set(dir, p),
      })
      grid.hold(true) // na starcie siatka czeka pod hero: oddalona i mocno wygięta
    }
  } catch (err) {
    console.error(err)
    grid = null
  }
  if (import.meta.env.DEV) Object.assign(window, { __grid: grid }) // do podglądu w konsoli podczas pracy
  // lista z prawdziwymi miniaturami: tylko gdy przeglądarka nie ma WebGL (inaczej lista jest w siatce)
  const list = createList(rowsEl, projects, atlas.thumbs, (i) => showProject(i, list.thumbRect(i)))

  // ===== Widok Work: siatka albo lista =====
  let view: View = 'grid'
  let gridOn = false // czy warstwa Work jest teraz na ekranie (albo w nią wchodzimy)
  let covered = false // czy zasłania ją otwarty pop-up
  const sync = () => {
    if (grid) grid.visible = gridOn && !covered
  }
  function measure() {
    if (!grid) return
    const w = stage.clientWidth, h = stage.clientHeight
    if (rows.wide !== wideRows()) {
      rows = buildRows(projects, atlas.images, wideRows(), maxTex)
      grid.setRows(rows)
    }
    grid.resize(w, h, dprNow())
    grid.place(0, workEl.offsetTop) // offsetTop nie liczy przesunięcia z animacji, więc to zawsze miejsce w spoczynku
    ruler.resize(w, h, dprNow())
  }
  function setView(v: View) {
    view = grid ? v : 'list'
    grid?.setView(view, !gridOn)
    $('vg').setAttribute('aria-pressed', String(view === 'grid'))
    $('vl').setAttribute('aria-pressed', String(view === 'list'))
  }
  $('vg').addEventListener('click', () => setView('grid'))
  $('vl').addEventListener('click', () => setView('list'))
  if (grid) rowsEl.remove()
  else {
    stage.hidden = true
    rowsEl.hidden = false
    $<HTMLButtonElement>('vg').disabled = true
    $('vg').title = 'The grid needs WebGL, which this browser does not support'
  }
  new ResizeObserver(() => measure()).observe(stage)
  measure()
  setView(grid && !narrow.matches ? 'grid' : 'list')

  // ===== Tryby i przejścia =====
  let mode: Mode = 'hero'
  let busy = false // trwa przejście między trybami
  let quiet = false // po przejściu kółko chwilę nic nie robi (touchpad jeszcze „dojeżdża”)
  let quietTimer = 0
  let restSection = 'about' // która część reszty strony jest teraz na ekranie
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('nav a[href^="#"]'))
  function markNav() {
    const id = mode === 'work' ? 'work' : mode === 'rest' ? restSection : ''
    links.forEach((a) => a.setAttribute('aria-current', String(a.hash === `#${id}`)))
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) if (e.isIntersecting) restSection = e.target.id
      markNav()
    },
    { root: restEl, rootMargin: '-40% 0px -55% 0px' },
  )
  io.observe($('about'))
  io.observe($('contact'))

  function armQuiet() {
    quiet = true
    clearTimeout(quietTimer)
    quietTimer = window.setTimeout(() => (quiet = false), 160)
  }

  /** Stan warstw po przejściu (albo od razu, na starcie). */
  function settle(m: Mode) {
    mode = m
    heroEl.classList.toggle('gone', m !== 'hero')
    heroEl.classList.remove('holed')
    workEl.classList.toggle('up', m === 'rest')
    heroEl.inert = m !== 'hero'
    workEl.inert = m !== 'work'
    restEl.inert = m !== 'rest'
    document.body.dataset.mode = m
    document.body.classList.toggle('named', m !== 'hero') // imię w pasku tylko wtedy, gdy nie widać dużego imienia
    gridOn = m === 'work'
    sync()
    pullUI.clear()
    if (m === 'work') pullUI.label('Home', 'About')
    if (m === 'rest') pullUI.label('Work', '')
    markNav()
  }

  /** Przewija resztę strony do sekcji (null = na samą górę). */
  function scrollRest(id: string | null, smooth: boolean) {
    const el = id ? document.getElementById(id) : null
    const bar = workEl.offsetTop // Work zaczyna się tuż pod paskiem
    restEl.scrollTo({ top: el ? Math.max(0, el.offsetTop - bar) : 0, behavior: smooth && !red ? 'smooth' : 'instant' })
  }

  /** Dziura soczewki w hero: otwiera się (open) albo zamyka wokół punktu x, y. */
  async function hole(open: boolean, at: Point) {
    const R = Math.hypot(Math.max(at.x, innerWidth - at.x), Math.max(at.y, innerHeight - at.y)) + 60
    heroEl.style.setProperty('--hx', `${at.x}px`)
    heroEl.style.setProperty('--hy', `${at.y}px`)
    heroEl.classList.remove('gone')
    heroEl.classList.add('holed')
    await tween(open ? 1100 : 900, (t) => {
      const e = easeInOut(t)
      const r = -60 + (open ? e : 1 - e) * (R + 60) // od -60: na starcie dziury w ogóle nie widać
      heroEl.style.setProperty('--r', `${r}px`)
      const rr = Math.max(0, r + 24) // brzeg soczewki: cienki pierścień w środku miękkiej krawędzi
      Object.assign(ring.style, {
        width: `${rr * 2}px`,
        height: `${rr * 2}px`,
        transform: `translate(${at.x - rr}px, ${at.y - rr}px)`,
        opacity: String(Math.sin(Math.PI * t) * 0.9),
      })
    })
    ring.style.opacity = '0'
  }

  /** Work odjeżdża w górę i odsłania resztę (down) albo zjeżdża z góry i ją zasłania. */
  async function slide(down: boolean) {
    const h = workEl.offsetHeight + workEl.offsetTop
    workEl.classList.remove('up')
    const opts: KeyframeAnimationOptions = { duration: red ? 1 : 850, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' }
    const off = `translateY(${-h}px)`
    const a = workEl.animate([{ transform: down ? 'none' : off }, { transform: down ? off : 'none' }], opts)
    // reszta strony lekko „podjeżdża” od dołu, jakby była dalej
    const b = restEl.animate(
      [
        { transform: down ? 'translateY(14vh)' : 'none', opacity: down ? 0.3 : 1 },
        { transform: down ? 'none' : 'translateY(14vh)', opacity: down ? 1 : 0.3 },
      ],
      opts,
    )
    await Promise.all([a.finished, b.finished])
    return () => {
      a.cancel()
      b.cancel()
    }
  }

  /** Przejdź do trybu next. at: skąd ma się otworzyć dziura w hero; anchor: sekcja reszty strony. */
  async function goTo(next: Mode, at?: Point | null, anchor?: string) {
    if (busy || caseView.isOpen) return
    if (next === mode) {
      if (next === 'rest' && anchor) scrollRest(anchor, true)
      return
    }
    busy = true
    const prev = mode
    const p = at ?? { x: innerWidth / 2, y: innerHeight / 2 }
    tag.hover(null, 0, 0)
    pullUI.clear()
    let done: (() => void) | null = null

    if (next === 'rest') scrollRest(anchor ?? null, false)
    if (prev === 'hero') {
      // pod hero czeka Work albo reszta strony; dziura odsłania to, co jest pod spodem
      workEl.classList.toggle('up', next === 'rest')
      if (next === 'work') {
        grid?.focusOn(0) // zawsze zaczynamy od projektu 01
        grid?.release()
        gridOn = true
        sync()
      }
      await hole(true, p)
    } else if (next === 'hero') {
      document.body.classList.remove('named')
      if (prev === 'work') grid?.hold()
      await hole(false, at ?? { x: innerWidth / 2, y: innerHeight * 0.4 })
      grid?.hold(true)
    } else if (prev === 'work') {
      done = await slide(true) // Work → reszta
    } else {
      // reszta → Work: kamera stoi przy dolnym brzegu, bo przyszliśmy z dołu
      grid?.arrive(1)
      gridOn = true
      sync()
      done = await slide(false)
    }

    settle(next)
    done?.()
    busy = false
    armQuiet()
    // adres pokazuje, gdzie jesteśmy (odświeżenie strony wraca w to samo miejsce)
    const hash = next === 'work' ? '#work' : next === 'rest' ? `#${anchor ?? 'about'}` : ''
    history.replaceState(history.state, '', `${location.pathname}${location.search}${hash}`)
    // fokus w nowej warstwie: klawiatura (strzałki, Page Down) działa od razu
    if (next === 'work') (grid ? canvas : rowsEl).focus({ preventScroll: true })
    else if (next === 'rest') restEl.focus({ preventScroll: true })
    else heroEl.querySelector<HTMLElement>('.btn')?.focus({ preventScroll: true })
  }

  // ===== Kółko, palec, linki =====
  const rowsEdge = grid ? null : edgeScroll(rowsEl, () => void goTo('hero'), () => void goTo('rest'), (d, p) => pullUI.set(d, p))
  const restEdge = edgeScroll(restEl, () => void goTo('work'), null, (d, p) => pullUI.set(d, p))
  addEventListener(
    'wheel',
    (e) => {
      if (caseView.isOpen || e.ctrlKey) return // pop-up przewija się sam; Ctrl + kółko to zoom przeglądarki
      if (busy || quiet) {
        e.preventDefault()
        if (quiet) armQuiet()
        return
      }
      if (mode === 'hero') {
        e.preventDefault()
        if (wheelPx(e) > 2) void goTo('work', { x: e.clientX, y: e.clientY })
      } else if (mode === 'work') {
        if (grid) {
          e.preventDefault()
          grid.wheel(e)
        } else rowsEdge?.wheel(e)
      } else if (!restEdge.wheel(e) && !restEl.contains(e.target as Node)) {
        // kółko nad paskiem u góry też przewija resztę strony
        e.preventDefault()
        restEl.scrollBy({ top: wheelPx(e) })
      }
    },
    { passive: false },
  )
  // hero na dotyku: przesunięcie palcem w górę otwiera Work
  let swipe: Point | null = null
  heroEl.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse') swipe = { x: e.clientX, y: e.clientY }
  })
  heroEl.addEventListener('pointerup', (e) => {
    if (swipe && swipe.y - e.clientY > 50) void goTo('work', { x: e.clientX, y: e.clientY })
    swipe = null
  })
  heroEl.addEventListener('pointercancel', () => (swipe = null))

  // linki do sekcji (pasek, przyciski w hero, stopka): zamiast skoku po stronie przejście między trybami
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]')
    if (!a || caseView.isOpen) return
    const id = a.hash.slice(1)
    const r = a.getBoundingClientRect()
    const at = e.detail > 0 ? { x: e.clientX, y: e.clientY } : { x: r.left + r.width / 2, y: r.top + r.height / 2 }
    if (id === 'top') void goTo('hero', at)
    else if (id === 'work') void goTo('work', at)
    else if (id === 'about' || id === 'contact') void goTo('rest', at, id)
    else return
    e.preventDefault()
  })

  // ===== Pop-up projektu =====
  // Link do projektu: adres strony + #folder-projektu (np. …/#hotb26).
  // Otwarcie dopisuje wpis do historii, więc przycisk „wstecz” (np. na telefonie) zamyka pop-up.
  const fromHash = () => projects.findIndex((p) => p.slug === decodeURIComponent(location.hash.slice(1)))
  let fromHistory = false // projekt otwiera się z adresu/historii: nie dopisujemy nowego wpisu
  let morph = true // czy pop-up ma wyrosnąć z kafla (nie, gdy otwieramy prosto z linku)

  /** Skąd pop-up ma wyrosnąć: obrazek projektu w siatce/liście, o ile go widać. */
  function origin(i: number): Rect | null {
    if (grid) {
      if (mode !== 'work') return null
      const r = grid.imageRect(i)
      return inView(r) ? r : null
    }
    return list.thumbRect(i)
  }

  /** Pokaż projekt i (siatka już do niego leci albo klik przyszedł z listy). */
  function showProject(i: number, from?: Rect | null) {
    const slug = `#${projects[i]!.slug}`
    if (caseView.isOpen) {
      caseView.swap(i)
      if (!fromHistory) history.replaceState(history.state, '', slug)
    } else {
      const rect = morph ? (from === undefined ? origin(i) : from) : null
      void caseView.open(i, rect).then(() => {
        if (!caseView.isOpen) return
        covered = true // siatka jest zasłonięta: nie rysujemy jej na próżno
        sync()
      })
      if (!fromHistory) history.pushState({ case: true }, '', slug)
    }
    fromHistory = false
    morph = true
  }
  /** Poprzedni / następny projekt w otwartym pop-upie (siatka za nim też przelatuje). */
  function switchTo(i: number) {
    if (grid && mode === 'work') grid.open(i)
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
      history.replaceState(null, '', `${location.pathname}${location.search}${mode === 'work' ? '#work' : ''}`)
      void closeCase()
    }
  }
  async function closeCase() {
    if (!caseView.isOpen) return
    const i = caseView.index
    covered = false
    sync()
    await caseView.close(() => origin(i))
    grid?.unzoom()
  }
  addEventListener('popstate', () => {
    const i = fromHash()
    if (i < 0) void closeCase()
    else if (i !== caseView.index) {
      fromHistory = true
      if (grid && mode === 'work') grid.open(i)
      else showProject(i)
    }
  })

  // ===== Klawiatura =====
  const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (caseView.isOpen) requestClose()
      return
    }
    if (caseView.isOpen || busy || e.altKey || e.ctrlKey || e.metaKey) return
    const t = e.target instanceof Element ? e.target : null
    const onControl = !!t?.closest('a, button, input, textarea, select')
    if (mode === 'hero') {
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !onControl)) {
        e.preventDefault()
        void goTo('work')
      }
      return
    }
    if (mode === 'rest') {
      // na samej górze About: w górę wraca do Work
      if (restEl.scrollTop <= 0 && (e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === 'Home')) {
        e.preventDefault()
        void goTo('work')
      }
      return
    }
    // Work
    if (e.key === 'PageUp' || e.key === 'Home') {
      e.preventDefault()
      void goTo('hero')
      return
    }
    if (e.key === 'PageDown' || e.key === 'End') {
      e.preventDefault()
      void goTo('rest')
      return
    }
    if (!grid) return // lista bez WebGL przewija się sama
    const dir = ARROWS[e.key]
    if (dir) {
      e.preventDefault()
      if (dir[1] < 0 && grid.atEdge(-1)) void goTo('hero')
      else if (dir[1] > 0 && grid.atEdge(1)) void goTo('rest')
      else grid.nudge(dir[0], dir[1])
    } else if ((e.key === 'Enter' || e.key === ' ') && t === canvas) {
      e.preventDefault()
      grid.openCenter()
    }
  })

  // ===== Start: tryb z adresu (…/#work, …/#about, …/#hotb26) albo hero =====
  const start = location.hash.slice(1)
  const linked = fromHash()
  if (linked >= 0 || start === 'work') {
    grid?.release(true)
    settle('work')
  } else if (start === 'about' || start === 'contact') {
    settle('rest')
    scrollRest(start, false)
  } else settle('hero')
  if (linked >= 0) {
    fromHistory = true
    morph = false
    grid?.focusOn(linked)
    showProject(linked)
  }

  // ===== Jedna pętla animacji: każda część rysuje tylko wtedy, gdy coś się u niej zmieniło =====
  const loop = (now: number) => {
    if (grid?.frame(now)) ruler.draw(grid.cam)
    if (mode === 'hero' || busy) nameLens?.frame()
    list.frame()
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
}
