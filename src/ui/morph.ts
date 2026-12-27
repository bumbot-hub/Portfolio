// „Przed i po” w jednym ujęciu (sekcja z `morph` w project.ts).
//
// 1. Stary ekran stoi na środku, a po chwili sam przesuwa się na bok i wchodzą uwagi (telefon: do góry, uwagi pod nim).
// 2. Jeden ruch kółka = jedna uwaga: świeci na liście i jest zaznaczona na ekranie.
// 3. Ruch za ostatnią uwagą puszcza resztę samoczynnie (przewijanie jest na ten czas zablokowane): uwagi i ekran zbierają się
//    w kształt (plik `shape`, np. serce z logo), a z niego wyskakuje nowy ekran z rozwiązaniami.
// Przewijanie w górę cofa wszystko. „Mniej ruchu” w systemie albo bardzo niskie okno: zwykły układ bez animacji (.static).

import type { Morph } from '../data/types'
import { esc } from '../lib/dom'
import { reducedMotion as red } from '../lib/motion'

const DELAY = 600 // po ilu ms od dojechania do sekcji ekran rusza na bok
const INTRO = 800 // jak długo się przesuwa (ms)
const MERGE = 1150 // składanie w kształt (ms)
const UNMERGE = 700 // i rozkładanie z powrotem (ms)
const POP = 800 // „pop” (ms)
const UNPOP = 350 // i jego cofnięcie (ms)
const FREE = 0.75 // od tego miejsca „pop” przewijanie znowu działa
// Długość sekcji w vh: same uwagi, każda uwaga z osobna, nowy ekran. Kółko skacze co uwagę, STEP czuć tylko przy palcu i pasku.
const LEAD = 20
const STEP = 18
const REST = 60

const SIZE = 0.82 // jak duży jest stary ekran obok uwag (1 = tyle, ile się zmieści)
const RAYS = 360 // z ilu punktów składa się obrys kształtu
const TAU = Math.PI * 2
const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const inOut = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2)
const out = (x: number) => 1 - (1 - x) ** 3
/** Dojazd z lekkim przestrzeleniem. */
const back = (x: number) => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2

/** HTML sekcji. Gdy brakuje któregoś pliku, `html` jest puste (podczas pracy: ramka z nazwą pliku). */
export function morphHtml(m: Morph, files: Record<string, string>, head: string, title: string, zoom: (src: string, alt: string) => string) {
  const names = [m.before.file, m.after.file, m.shape]
  const [a, b, shape] = names.map((f) => files[f])
  const used = [a, b, shape].filter((s): s is string => !!s)
  if (!a || !b || !shape) {
    const miss = names.filter((f) => !files[f]).map((f) => `<figure class="miss"><div>${esc(f)}</div></figure>`)
    return { html: import.meta.env.DEV ? `<div class="st">${head}</div>${miss.join('')}` : '', used }
  }
  const capA = m.before.caption ?? 'Before'
  const capB = m.after.caption ?? 'After'
  const list = (items: string[], cls: string, label: string, spots?: Morph['spots']) =>
    `<ul class="mo-notes ${cls}" aria-label="${esc(label)}">${items
      .map((t, i) => {
        const [name, ...rest] = t.split(' — ')
        return `<li${spots?.[i] ? ` data-spot="${spots[i]!.join(',')}"` : ''}><b>${esc(name!)}</b>${rest.length ? ` <span>${esc(rest.join(' — '))}</span>` : ''}</li>`
      })
      .join('')}</ul>`
  const html =
    `<div class="mo${red ? ' static' : ''}" style="--mo:${esc(m.color)};--scroll:${LEAD + STEP * m.problems.length + REST}vh"><div class="mo-pin"><div class="st">${head}</div><div class="mo-stage">` +
    list(m.problems, 'mo-bad', capA, m.spots) +
    `<div class="mo-box mo-a">${zoom(a, `${title}: ${capA}`)}<i class="mo-spot"></i><span class="cmp-tag cmp-tag-a" aria-hidden="true">${esc(capA)}</span>` +
    `<i class="mo-flood"></i><img class="mo-shape" src="${esc(shape)}" alt=""></div>` +
    `<div class="mo-box mo-b">${zoom(b, `${title}: ${capB}`)}<span class="cmp-tag cmp-tag-a" aria-hidden="true">${esc(capB)}</span></div>` +
    list(m.solutions, 'mo-good', capB) +
    `</div></div></div>`
  return { html, used }
}

interface Size {
  w: number
  h: number
}
interface State {
  stage: Size
  a: Size
  b: Size
  ax: number // gdzie stoi stary ekran obok uwag (względem środka sceny)
  ay: number
  nx: number // uwagi
  ny: number
  bad: { y: number }[] // środek każdej uwagi względem środka listy
  by: number // nowy ekran i rozwiązania
  gy: number
  small: number // wysokość złożonego kształtu
  rays: number[] // odległość obrysu od środka w każdym kierunku (ułamek wysokości kształtu)
  intro: number
  merge: number
  pop: number
  seen: number // kiedy sekcja weszła na ekran (0 = jeszcze nie)
  at: number
  done: number // ile było przewinięte w poprzedniej klatce (vh)
}

/** Obrys kształtu: rysuje plik na małym płótnie i w każdym kierunku od środka szuka ostatniego widocznego piksela. */
function trace(img: HTMLImageElement): number[] {
  const h = 1024
  const w = Math.round((h * (img.naturalWidth || 1)) / (img.naturalHeight || 1))
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d', { willReadFrequently: true })!
  g.drawImage(img, 0, 0, w, h)
  const px = g.getImageData(0, 0, w, h).data
  return Array.from({ length: RAYS }, (_, i) => {
    const t = (i / RAYS) * TAU
    for (let r = Math.hypot(w, h) / 2; r > 0; r -= 0.5) {
      const x = Math.floor(w / 2 + Math.cos(t) * r)
      const y = Math.floor(h / 2 + Math.sin(t) * r)
      if (x >= 0 && y >= 0 && x < w && y < h && px[(y * w + x) * 4 + 3]! > 127) return r / h
    }
    return 0.5
  })
}

/**
 * clip-path na środku pudełka, jak przesłona: q = 0 to kształt tak duży, że widać cały prostokąt,
 * q = 1 to sam kształt o wysokości `tall`. Po drodze kształt się zaciska, więc cały czas ma swoje krawędzie.
 */
function outline(box: Size, tall: number, rays: number[], q: number): string {
  if (q <= 0) return 'none'
  const corner = Math.atan2(box.h, box.w)
  const angles = Array.from({ length: RAYS }, (_, i) => (i / RAYS) * TAU)
  angles.push(corner, Math.PI - corner, Math.PI + corner, TAU - corner) // rogi, żeby prostokąt nie był ścięty
  angles.sort((x, y) => x - y)
  const dirs = angles.map((t) => {
    const cos = Math.cos(t), sin = Math.sin(t)
    const k = (t / TAU) * RAYS
    const i = Math.floor(k)
    return {
      cos,
      sin,
      rect: Math.min(box.w / 2 / Math.max(1e-6, Math.abs(cos)), box.h / 2 / Math.max(1e-6, Math.abs(sin))),
      shape: mix(rays[i % RAYS]!, rays[(i + 1) % RAYS]!, k - i) * tall,
    }
  })
  const grow = mix(Math.max(...dirs.map((d) => d.rect / d.shape)), 1, q)
  const pts = dirs.map((d) => {
    const r = Math.min(d.rect, d.shape * grow)
    return `${(box.w / 2 + d.cos * r).toFixed(1)}px ${(box.h / 2 + d.sin * r).toFixed(1)}px`
  })
  return `polygon(${pts.join(',')})`
}

/** Steruje wszystkimi takimi sekcjami w przewijanym pop-upie `scroller`. */
export function createMorphs(scroller: HTMLElement) {
  const states = new WeakMap<HTMLElement, State>()
  let raf = 0

  /** Blokada przewijania, gdy animacja gra sama: miejsce, w którym pop-up ma stać. */
  let lock: { x: HTMLElement; top: number } | null = null
  const locked = () => !!lock?.x.isConnected && !scroller.hidden
  const hold = () => {
    if (lock && locked() && Math.abs(scroller.scrollTop - lock.top) > 1) scroller.scrollTop = lock.top
  }

  const part = (x: HTMLElement, s: string) => x.querySelector<HTMLElement>(s)!

  /** Liczy rozmiary i miejsca wszystkiego na scenie. Tylko po wstawieniu treści, wczytaniu grafik i zmianie okna. */
  function measure(x: HTMLElement) {
    const stage = part(x, '.mo-stage'), bad = part(x, '.mo-bad'), good = part(x, '.mo-good')
    x.classList.remove('static')
    const W = stage.clientWidth, H = stage.clientHeight
    const ratio = (s: string) => {
      const im = x.querySelector<HTMLImageElement>(s)!
      return im.naturalWidth ? im.naturalWidth / im.naturalHeight : 16 / 9
    }
    const ra = ratio('.mo-a .zoom img'), rb = ratio('.mo-b .zoom img')
    const side = W >= 760 // uwagi obok ekranu; na wąskim pod nim
    const gap = side ? 56 : 20
    bad.style.width = `${side ? Math.min(360, W * 0.3) : W}px`
    const nw = bad.offsetWidth, nh = bad.offsetHeight

    const aw = side ? Math.min(W - nw - gap, H * 0.94 * ra) * SIZE : Math.min(W, (H - nh - gap) * ra)
    const a = { w: aw, h: aw / ra }
    good.style.width = `${W}px`
    const bw = Math.min(W, (H - good.offsetHeight - gap - 16) * rb) * (side ? 0.92 : 1)
    if (side) good.style.width = `${Math.max(bw, Math.min(W, 720))}px`
    const gh = good.offsetHeight
    const b = { w: bw, h: bw / rb }

    if (red || H < 340 || a.w < 200 || b.w < 200) return setStatic(x)

    const old = states.get(x)
    const img = part(x, '.mo-shape') as HTMLImageElement
    const st: State = {
      stage: { w: W, h: H },
      a,
      b,
      ax: side ? -(gap + nw) / 2 : 0,
      ay: side ? 0 : -(gap + nh) / 2,
      nx: side ? (a.w + gap) / 2 : 0,
      ny: side ? 0 : (a.h + gap) / 2,
      bad: Array.from(bad.children).map((li) => ({ y: (li as HTMLElement).offsetTop + (li as HTMLElement).offsetHeight / 2 - nh / 2 })),
      by: -(gap + gh) / 2 + 8,
      gy: (b.h + gap) / 2 + 8,
      small: Math.max(110, Math.min(180, H * 0.28)),
      rays: img.complete && img.naturalWidth ? trace(img) : Array<number>(RAYS).fill(0.5),
      intro: old?.intro ?? 0,
      merge: old?.merge ?? 0,
      pop: old?.pop ?? 0,
      seen: old?.seen ?? 0,
      at: old?.at ?? 0,
      done: old?.done ?? -Infinity,
    }
    states.set(x, st)
    for (const [s, size] of [['.mo-a', a], ['.mo-b', b]] as const) Object.assign(part(x, s).style, { width: `${size.w}px`, height: `${size.h}px` })
    img.style.height = `${a.h * 0.96}px`
  }

  function setStatic(x: HTMLElement) {
    states.delete(x)
    x.classList.add('static')
    x.querySelectorAll<HTMLElement>('.mo-stage, .mo-stage *').forEach((e) => e.removeAttribute('style'))
  }

  function paint(x: HTMLElement, st: State) {
    const boxA = part(x, '.mo-a'), boxB = part(x, '.mo-b')
    const i = inOut(st.intro), m = st.merge, p = st.pop

    // ekran i uwagi → kształt
    const tallA = st.a.h * 0.96
    const home = inOut(seg(m, 0.1, 0.65)) // powrót na środek
    const ax = st.ax * i * (1 - home), ay = st.ay * i * (1 - home)
    let scale = mix(1, st.small / tallA, inOut(seg(m, 0.12, 1)))
    // pop: kształt się kurczy, a potem wystrzeliwuje; chowa się pod nowym ekranem
    if (p > 0) scale *= p < 0.22 ? mix(1, 0.82, inOut(p / 0.22)) : mix(0.82, Math.max(1, (st.b.h * 0.72) / st.small), out(seg(p, 0.22, 0.7)))
    const by = st.by * inOut(seg(p, 0.35, 0.9))
    boxA.style.transform = `translate(-50%, -50%) translate(${ax}px, ${ay + by}px) scale(${scale})`
    boxA.style.clipPath = outline(st.a, tallA, st.rays, out(seg(m, 0.12, 0.72)))
    boxA.style.visibility = p >= 1 ? 'hidden' : ''
    // kolor rozlewa się od przycisku na starym ekranie
    part(x, '.mo-flood').style.clipPath = `circle(${inOut(seg(m, 0.34, 0.7)) * 120}% at 50% 70%)`
    part(x, '.mo-shape').style.transform = `translate(-50%, -50%) scale(${m > 0.78 ? Math.max(0, back(seg(m, 0.78, 1))) : 0})`

    const bad = part(x, '.mo-bad')
    bad.style.transform = `translate(-50%, -50%) translate(${st.nx}px, ${st.ny}px)`
    bad.style.visibility = m >= 0.5 || st.intro <= 0 ? 'hidden' : ''
    Array.from(bad.children).forEach((el, k) => {
      const li = el as HTMLElement
      const show = out(seg(st.intro, 0.3 + k * 0.12, 0.76 + k * 0.12))
      const go = inOut(seg(m, k * 0.05, 0.36 + k * 0.05))
      const dx = (ax - st.nx) * go, dy = (ay - st.ny - st.bad[k]!.y) * go
      li.style.transform = `translate(${dx - 32 * (1 - show)}px, ${dy}px) scale(${1 - go})`
      li.style.opacity = String(show)
    })

    // nowy ekran
    const grow = back(seg(p, 0.34, 1))
    boxB.style.visibility = p > 0.34 ? '' : 'hidden'
    boxB.style.transform = `translate(-50%, -50%) translate(0, ${by}px) scale(${Math.max(0.05, mix(0.15, 1, grow))})`
    boxB.style.clipPath = outline(st.b, st.b.h * 0.96, st.rays, 1 - inOut(seg(p, 0.45, 0.95)))
    const good = part(x, '.mo-good')
    good.style.transform = `translate(-50%, -50%) translate(0, ${st.gy}px)`
    good.style.visibility = p > 0.6 ? '' : 'hidden'
    Array.from(good.children).forEach((el, k) => {
      const show = out(seg(p, 0.62 + k * 0.07, 0.84 + k * 0.07))
      ;(el as HTMLElement).style.transform = `translateY(${-16 * (1 - show)}px)`
      ;(el as HTMLElement).style.opacity = String(show)
    })
  }

  /** Ile przewinięto od przyklejenia sekcji (vh) i gdzie zaczyna się część samoczynna. */
  function progress(x: HTMLElement) {
    const top = parseFloat(getComputedStyle(part(x, '.mo-pin')).top) || 0
    const n = part(x, '.mo-bad').children.length
    return { done: ((top - x.getBoundingClientRect().top) * 100) / innerHeight, n, auto: LEAD + STEP * n }
  }

  function update() {
    raf = 0
    const now = performance.now()
    let busy = false
    for (const x of Array.from(scroller.querySelectorAll<HTMLElement>('.mo:not(.static)'))) {
      const st = states.get(x)
      if (!st) continue
      const { done, n, auto } = progress(x)
      const dt = Math.min(50, now - st.at || 16)
      st.at = now

      if (!st.seen && done > -30) {
        st.seen = now
        setTimeout(schedule, DELAY + 10)
      }
      const play = done >= auto
      // blokada tylko przy wejściu z góry; kto przeskoczył sekcję albo wraca z dołu, przewija normalnie
      if (play && st.done < auto && done < auto + 30 && st.pop < FREE) {
        lock = { x, top: Math.round(scroller.scrollTop - ((done - auto - 2) * innerHeight) / 100) }
        hold()
      }
      st.done = done

      const start = st.seen > 0 && (now - st.seen >= DELAY || done >= LEAD)
      if (start && st.intro < 1) st.intro = Math.min(1, st.intro + (dt / INTRO) * (done >= LEAD ? 2 : 1))
      const merge = play && st.intro >= 1 ? 1 : 0
      if (merge) st.merge = Math.min(1, st.merge + dt / MERGE)
      else if (st.pop <= 0) st.merge = Math.max(0, st.merge - dt / UNMERGE) // najpierw cofa się „pop”
      const pop = merge && st.merge >= 1 ? 1 : 0
      if (pop !== st.pop) st.pop = pop ? Math.min(1, st.pop + dt / POP) : Math.max(0, st.pop - dt / UNPOP)
      if (lock?.x === x && (st.pop >= FREE || !play)) lock = null

      focus(x, !play && done >= LEAD ? Math.min(n - 1, Math.floor((done - LEAD) / STEP)) : -1)
      paint(x, st)
      if ((start && st.intro < 1) || st.merge !== merge || st.pop !== pop) busy = true
    }
    if (busy) schedule()
  }
  function schedule() {
    if (!raf) raf = requestAnimationFrame(update)
  }

  /** Podświetla uwagę nr k i jej miejsce na starym ekranie (-1 = żadna). Ruch ramki robi CSS. */
  function focus(x: HTMLElement, k: number) {
    const bad = part(x, '.mo-bad'), spot = part(x, '.mo-spot')
    bad.classList.toggle('focusing', k >= 0)
    Array.from(bad.children).forEach((li, i) => li.classList.toggle('on', i === k))
    const at = k >= 0 ? (bad.children[k] as HTMLElement).dataset.spot : undefined
    spot.classList.toggle('on', !!at)
    const [l, t, w, h] = at ? at.split(',') : [0, 0, 100, 100] // bez uwagi ramka obejmuje cały ekran, więc nic nie ciemnieje
    Object.assign(spot.style, { left: `${l}%`, top: `${t}%`, width: `${w}%`, height: `${h}%` })
  }

  /** Dokąd przeskoczyć o jedną uwagę; null = zwykłe przewijanie. */
  function stepTo(dir: number): number | null {
    if (scroller.hidden) return null
    for (const x of Array.from(scroller.querySelectorAll<HTMLElement>('.mo:not(.static)'))) {
      const { done, n, auto } = progress(x)
      if (done <= 0 || done > auto + 15) continue
      const now = done >= auto ? n : done < LEAD ? -1 : Math.floor((done - LEAD) / STEP)
      const next = now + dir
      if (next < -1 || next > n) return null // wyjście z sekcji w górę albo w dół
      const at = next < 0 ? 2 : next >= n ? auto + 2 : LEAD + STEP * (next + 0.5)
      return scroller.scrollTop + ((at - done) * innerHeight) / 100
    }
    return null
  }

  const refresh = () => {
    scroller.querySelectorAll<HTMLElement>('.mo').forEach(measure)
    schedule()
  }
  scroller.addEventListener(
    'scroll',
    () => {
      hold()
      schedule()
    },
    { passive: true },
  )
  addEventListener('resize', refresh)

  // Kółko i klawisze: jak przy plakacie (src/ui/poster.ts), jeden ruch = jedna uwaga bez względu na siłę
  const PAUSE = 150 // tyle ciszy (ms) kończy ruch
  const REPEAT = 300
  let last = 0
  let lastSize = 0
  let stepped = 0
  let mine = false // ten ruch zmienił już uwagę, więc jego reszta nie przewija strony
  scroller.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || !e.deltaY) return
      const now = performance.now()
      const size = Math.abs(e.deltaY) * (e.deltaMode ? 33 : 1)
      const go = now - last > PAUSE || (size >= 80 && size >= lastSize && now - stepped > REPEAT)
      last = now
      lastSize = size
      if (locked()) {
        e.preventDefault()
        mine = true
        stepped = now
        return
      }
      if (go) mine = false
      const to = stepTo(Math.sign(e.deltaY))
      if (to === null) {
        if (mine) e.preventDefault()
        return
      }
      e.preventDefault()
      if (!go) return
      mine = true
      stepped = now
      scroller.scrollTop = to
    },
    { passive: false },
  )
  scroller.addEventListener(
    'touchmove',
    (e) => {
      if (locked() && e.cancelable) e.preventDefault()
    },
    { passive: false },
  )
  let keyed = 0
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return
    const space = e.key === ' ' && !(e.target as HTMLElement).closest?.('button, a, input')
    const down = e.key === 'ArrowDown' || e.key === 'PageDown' || (space && !e.shiftKey)
    const up = e.key === 'ArrowUp' || e.key === 'PageUp' || (space && e.shiftKey)
    if (locked()) {
      if (down || up || e.key === 'Home' || e.key === 'End') e.preventDefault()
      return
    }
    const to = down || up ? stepTo(down ? 1 : -1) : null
    if (to === null) return
    e.preventDefault()
    if (e.repeat && performance.now() - keyed < REPEAT) return
    keyed = performance.now()
    scroller.scrollTop = to
  })

  return {
    /** Po wstawieniu nowej treści. */
    init() {
      lock = null
      const all = Array.from(scroller.querySelectorAll<HTMLElement>('.mo'))
      if (!all.length || red) return
      all.forEach((x) =>
        x.querySelectorAll('img').forEach((im) => {
          if (!im.complete) im.addEventListener('load', refresh, { once: true })
        }),
      )
      void document.fonts?.ready.then(refresh)
      refresh()
    },
  }
}
