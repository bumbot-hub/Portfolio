import { useEffect, useImperativeHandle, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import ProgressRail from './ProgressRail.jsx'
import './ProjectTiles.css'

const BASE = import.meta.env.BASE_URL
const EASE = 0.12      // wygładzanie przewijania (0–1, mniej = płynniej/wolniej)
const COPIES = 3       // ile razy powtarzamy siatkę — wystarczy, żeby w dół nigdy nie było „końca”
const MAIN = 0         // kopia, która jest „prawdziwa” (fokus, czytniki ekranu); reszta jest inert

// Pozycja siatki zapamiętana między wejściami — po powrocie z podstrony kafle stoją tam, gdzie je zostawiono.
let lastOffset = 0

// Wideo (mp4/webm) albo obrazek/GIF na kaflu; bez pliku — animowany placeholder.
function TileMedia({ src, label }) {
    if (!src) return <span className="tile-gif" aria-hidden="true"><span>[ {label} ]</span></span>
    const url = `${BASE}${src}`
    if (/\.(mp4|webm)$/i.test(src)) {
        return <video className="tile-media" src={url} autoPlay muted loop playsInline aria-hidden="true" />
    }
    return <img className="tile-media" src={url} alt="" loading="lazy" />
}

function ProjectTile({ project, rail }) {
    return (
        <Link
            to={`/projects/${project.slug}`}
            className={`tile tile--${project.tile} tone-${project.tone}`}
            data-name={project.heading}
            data-rail={rail}
        >
            <TileMedia src={project.media} label={project.imageLabel || project.heading} />
            <span className="tile-meta">
                <span className="tile-title h-display">{project.tileTitle || project.heading}</span>
            </span>
        </Link>
    )
}

function LogoTile({ logo, rail }) {
    const content = logo.image
        ? <img className="logo-img" src={`${BASE}${logo.image}`} alt={logo.name} loading="lazy" />
        : <span className="logo-placeholder h-display">{logo.name}</span>

    // Gdy podstrona logo będzie gotowa (page: true), kafel staje się linkiem.
    return logo.page ? (
        <Link to={`/logos/${logo.slug}`} className="tile tile--small tile--logo" data-name={`${logo.name} · logo`} data-rail={rail}>
            {content}
        </Link>
    ) : (
        <div className="tile tile--small tile--logo" data-name={`${logo.name} · logo`} data-soon="true" data-rail={rail}>
            {content}
        </div>
    )
}

// Układa projekty i logotypy w kolejności z `order` ('slug' albo 'logo:slug'); reszta trafia na koniec.
function buildItems(projects, logos, order) {
    const items = []
    const seen = new Set()
    order.forEach((key) => {
        const isLogo = key.startsWith('logo:')
        const slug = isLogo ? key.slice(5) : key
        const data = isLogo ? logos.find((l) => l.slug === slug) : projects.find((p) => p.slug === slug)
        if (data && !seen.has(key)) { items.push({ key, isLogo, data }); seen.add(key) }
    })
    projects.forEach((p) => { if (!seen.has(p.slug)) items.push({ key: p.slug, isLogo: false, data: p }) })
    logos.forEach((l) => { if (!seen.has(`logo:${l.slug}`)) items.push({ key: `logo:${l.slug}`, isLogo: true, data: l }) })
    return items
}

// Siatka kafli w oknie o wysokości ekranu, przewijana w nieskończonej pętli.
// W dół pętla bez końca; w górę siatka ma początek (atTop) — stamtąd Home.jsx wraca do hero.
// Po zatrzymaniu pozycja wraca do pierwszego okrążenia, więc do początku zawsze jest max. jedna długość siatki.
// Przewijaniem steruje Home.jsx przez `ref`: scrollBy / atTop / pageHeight. `onUp` wraca do hero.
export default function ProjectTiles({ projects, logos = [], order = [], onUp, ref }) {
    const items = buildItems(projects, logos, order)
    const orderedProjects = items.filter((it) => !it.isLogo).map((it) => it.data)

    const viewportRef = useRef(null)
    const stackRef = useRef(null)
    // cur/tgt rosną bez końca w obie strony; pozycję w pętli liczymy modulo okres (wysokość jednej kopii)
    const st = useRef({ cur: lastOffset, tgt: lastOffset, raf: null, period: 1, vh: 1, tiles: [] })
    const [tip, setTip] = useState(null) // { x, y, name, soon }
    const [active, setActive] = useState(0)

    // Przesuwa siatkę i zaznacza na pasku projekt najbliżej środka okna.
    const paint = () => {
        const s = st.current
        const stack = stackRef.current
        if (!stack) return
        const y = ((s.cur % s.period) + s.period) % s.period   // pozycja w pętli: 0 … okres
        const base = y + MAIN * s.period
        stack.style.transform = `translate3d(0, ${-base}px, 0)`
        viewportRef.current?.classList.toggle('is-top', s.cur < 2)   // na początku bez zaniku u góry
        lastOffset = s.cur

        let best = Infinity, bestRail = 0
        for (const t of s.tiles) {
            if (t.rail === null) continue
            const dist = Math.abs(t.top + t.h / 2 - base - s.vh / 2)
            if (dist < best) { best = dist; bestRail = t.rail }
        }
        setActive(bestRail)
    }

    const tick = () => {
        const s = st.current
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        s.cur += (s.tgt - s.cur) * (reduce ? 1 : EASE)
        if (Math.abs(s.tgt - s.cur) < 0.3) s.cur = s.tgt
        // zatrzymane gdzieś w dalszym okrążeniu → to samo miejsce w pierwszym (wizualnie bez zmian)
        if (s.cur === s.tgt && s.cur >= s.period) s.cur = s.tgt = s.cur % s.period
        paint()
        s.raf = s.cur !== s.tgt ? requestAnimationFrame(tick) : null
    }

    const scrollBy = (d) => {
        const s = st.current
        s.tgt = Math.max(0, s.tgt + d)   // w górę nie dalej niż początek siatki
        setTip(null) // tooltip znika przy przewijaniu, żeby nie wisiał nad innym kaflem
        if (!s.raf) s.raf = requestAnimationFrame(tick)
    }

    useImperativeHandle(ref, () => ({
        scrollBy,
        atTop: () => st.current.tgt <= 1 && st.current.cur <= 2,
        pageHeight: () => viewportRef.current?.clientHeight ?? 600,
    }))

    // Pomiar: okres pętli, wysokość okna i pozycje kafli w stosie (bez transformacji — offsetTop ich nie uwzględnia).
    useEffect(() => {
        const measure = () => {
            const s = st.current
            const vp = viewportRef.current, stack = stackRef.current
            if (!vp || !stack) return
            const grids = stack.children
            s.vh = vp.clientHeight
            s.period = grids.length > 1 ? grids[1].offsetTop - grids[0].offsetTop : grids[0].offsetHeight
            s.tiles = Array.from(stack.querySelectorAll('.tile'), (el) => ({
                el,
                top: el.offsetTop + el.offsetParent.offsetTop,   // kafel w siatce + siatka w stosie
                h: el.offsetHeight,
                rail: el.dataset.rail != null ? Number(el.dataset.rail) : null,
            }))
            paint()
        }
        const ro = new ResizeObserver(measure)
        ro.observe(viewportRef.current)
        ro.observe(stackRef.current)
        measure()
        return () => {
            ro.disconnect()
            if (st.current.raf) cancelAnimationFrame(st.current.raf)
            st.current.raf = null
        }
    }, []) // eslint-disable-line react-hooks/exhaustive-deps

    // Tab do kafla — przewiń tak, żeby kafel stanął na środku okna.
    const onFocus = (e) => {
        const el = e.target.closest('.tile')
        const t = st.current.tiles.find((x) => x.el === el)
        if (!t) return
        const s = st.current
        const y = ((s.tgt % s.period) + s.period) % s.period
        scrollBy(t.top + t.h / 2 - (y + MAIN * s.period) - s.vh / 2)
    }

    // Tooltip przy kursorze — jeden handler na całą siatkę.
    const onMove = (e) => {
        const tile = e.target.closest('.tile')
        if (!tile) return setTip(null)
        setTip({ x: e.clientX, y: e.clientY, name: tile.dataset.name, soon: tile.dataset.soon === 'true' })
    }

    const grid = (copy) => (
        <div key={copy} className="tiles" inert={copy !== MAIN} aria-hidden={copy !== MAIN || undefined}>
            {items.map((it) => it.isLogo
                ? <LogoTile key={it.key} logo={it.data} rail={null} />
                : <ProjectTile key={it.key} project={it.data} rail={orderedProjects.indexOf(it.data)} />
            )}
        </div>
    )

    return (
        <div className="projects side-pad">
            <div className="projects-layout">
                <ProgressRail count={orderedProjects.length} active={active}
                              progress={orderedProjects.length > 1 ? (active / (orderedProjects.length - 1)) * 100 : 0} />

                <div className="projects-main">
                    <header className="projects-head">
                        <h2 className="projects-title h-display">/projects/</h2>
                        {onUp && <button type="button" className="projects-up mono" onClick={onUp}>↑ intro</button>}
                    </header>

                    <div ref={viewportRef} className="tiles-viewport">
                        <div ref={stackRef} className="tiles-stack"
                             onMouseMove={onMove} onMouseLeave={() => setTip(null)} onFocus={onFocus}>
                            {Array.from({ length: COPIES }, (_, i) => grid(i))}
                        </div>
                    </div>
                </div>
            </div>

            {/* portal: .home-track ma transform, więc position: fixed w środku liczyłby się od niego, a nie od ekranu */}
            {tip && createPortal(
                <div className="tile-tip" style={{ left: tip.x, top: tip.y }} aria-hidden="true">
                    <span className="tile-tip-name">{tip.name}</span>
                    <span className="tile-tip-cta h-display">{tip.soon ? 'SOON' : 'SEE MORE →'}</span>
                </div>,
                document.body
            )}
        </div>
    )
}
