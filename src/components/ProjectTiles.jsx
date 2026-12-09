import { useEffect, useImperativeHandle, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { LINKS } from '../data/links.js'
import './ProjectTiles.css'

const BASE = import.meta.env.BASE_URL
const EASE = 0.12      // wygładzanie przewijania (0–1, mniej = płynniej/wolniej)

// Pozycja galerii zapamiętana między wejściami — po powrocie z podstrony kafle stoją tam, gdzie je zostawiono.
let lastOffset = 0

// Wideo (mp4/webm) albo obrazek/GIF na kaflu; bez pliku — animowany placeholder.
function TileMedia({ src, label }) {
    if (!src) return <span className="tile-gif" aria-hidden="true"><span>[ {label} ]</span></span>
    const url = `${BASE}${src}`
    if (/\.(mp4|webm)$/i.test(src)) {
        return <video className="tile-media" src={url} autoPlay muted loop playsInline aria-hidden="true" />
    }
    return <img className="tile-media" src={url} alt="" loading="lazy" draggable="false" />
}

// Kolaż na kaflu: kilka gotowych grafik ułożonych w kodzie (prototyp KV, dopóki nie ma właściwego).
// x, y, w — % kafla; rot — obrót; hx, hy, hr — o ile element odjeżdża po najechaniu (kafel się „rozsypuje”).
// crop — wycinek obrazka w pikselach { x, y, w, h, iw, ih } (iw, ih = pełny rozmiar pliku); frame — twarda ramka i cień.
function TileCollage({ collage }) {
    return (
        <span className="tile-collage" aria-hidden="true"
              style={collage.bg ? { backgroundImage: `url(${BASE}${collage.bg})` } : undefined}>
            {collage.layers.map((l, i) => {
                const style = {
                    left: `${l.x}%`, top: `${l.y}%`, width: `${l.w}%`, zIndex: l.z ?? i,
                    '--r': `${l.rot ?? 0}deg`, '--hx': `${l.hx ?? 0}%`, '--hy': `${l.hy ?? 0}%`, '--hr': `${l.hr ?? l.rot ?? 0}deg`,
                }
                const cls = `tile-layer${l.frame ? ' is-framed' : ''}`
                if (!l.crop) return <img key={i} className={cls} style={style} src={`${BASE}${l.src}`} alt="" loading="lazy" draggable="false" />
                const c = l.crop
                return (
                    <span key={i} className={`${cls} is-crop`} style={{ ...style, aspectRatio: `${c.w} / ${c.h}` }}>
                        <img src={`${BASE}${l.src}`} alt="" loading="lazy" draggable="false"
                             style={{ width: `${(c.iw / c.w) * 100}%`, left: `${(-c.x / c.w) * 100}%`, top: `${(-c.y / c.h) * 100}%` }} />
                    </span>
                )
            })}
        </span>
    )
}

function ProjectTile({ project }) {
    return (
        <Link
            to={`/projects/${project.slug}`}
            className={`tile tile--${project.tile} tone-${project.tone}`}
            data-name={project.heading}
            data-tags={project.tags?.join(' · ')}
            data-line={project.tileLine}
            draggable="false"
        >
            {project.media || !project.collage
                ? <TileMedia src={project.media} label={project.imageLabel || project.heading} />
                : <TileCollage collage={project.collage} />}
            <span className="tile-meta">
                {project.tags?.length > 0 && <span className="tile-tags mono">{project.tags.join(' · ')}</span>}
                <span className="tile-title h-display">{project.tileTitle || project.heading}</span>
                {project.tileLine && <span className="tile-line">{project.tileLine}</span>}
            </span>
        </Link>
    )
}

// Ostatni kafel galerii: zaproszenie do kontaktu, żeby galeria nie kończyła się ślepym zaułkiem.
function ContactTile() {
    return (
        <Link to="/contact" className="tile tile--end" data-name="Contact" data-cta="SAY HI →" draggable="false">
            <span className="tile-meta">
                <span className="tile-tags mono">Open to internships & freelance</span>
                <span className="tile-title h-display">{"Let's work\ntogether →"}</span>
                {LINKS.email && <span className="tile-line">{LINKS.email}</span>}
            </span>
        </Link>
    )
}

// Jeden podłużny kafel (2×1) ze wszystkimi logotypami w jednym rzędzie.
// Logo z gotową podstroną (page: true) jest linkiem do /logos/<slug>; reszta to sam obrazek.
function LogofolioTile({ logos: all }) {
    // tylko gotowe prace (z obrazkiem) — mniej komórek = większe logotypy
    const logos = all.filter((l) => l.image)
    const anyPage = logos.some((l) => l.page)
    return (
        <div className="tile tile--wide tile--logofolio" data-name="Logofolio" data-soon={anyPage ? undefined : 'true'}>
            <span className="logofolio-grid" style={{ '--n': logos.length }}>
                {logos.map((logo) => {
                    const content = <img className="logo-img" src={`${BASE}${logo.image}`} alt={logo.name} loading="lazy" draggable="false" />
                    return logo.page
                        ? <Link key={logo.slug} to={`/logos/${logo.slug}`} className="logofolio-cell" draggable="false">{content}</Link>
                        : <span key={logo.slug} className="logofolio-cell">{content}</span>
                })}
            </span>
            <span className="tile-meta logofolio-meta">
                <span className="tile-title h-display">Logofolio</span>
            </span>
        </div>
    )
}

// Układa kafle w kolejności z `order` ('slug' projektu albo 'logofolio'); reszta trafia na koniec.
function buildItems(projects, logos, order) {
    const items = []
    const seen = new Set()
    const push = (key) => {
        if (seen.has(key)) return
        if (key === 'logofolio') { if (logos.some((l) => l.image)) items.push({ key, isLogo: true }) }
        else {
            const data = projects.find((p) => p.slug === key)
            if (data) items.push({ key, isLogo: false, data })
        }
        seen.add(key)
    }
    order.forEach(push)
    projects.forEach((p) => push(p.slug))
    push('logofolio')
    return items
}

// Galeria kafli (2 rzędy) przewijana w poziomie — ma początek i koniec, pod nią kreska postępu.
// Przewijaniem steruje Home.jsx przez `ref`: scrollBy / atStart / pageSize. `onUp` wraca do hero.
export default function ProjectTiles({ projects, logos = [], order = [], onUp, ref }) {
    const items = buildItems(projects, logos, order)

    const viewportRef = useRef(null)
    const stackRef = useRef(null)
    const fillRef = useRef(null)
    const st = useRef({ cur: lastOffset, tgt: lastOffset, raf: null, max: 0 })
    const [tip, setTip] = useState(null) // { x, y, name, soon }

    // Przesuwa galerię i kreskę postępu (bez Reacta — co klatkę).
    const paint = () => {
        const s = st.current, stack = stackRef.current, vp = viewportRef.current
        if (!stack || !vp) return
        stack.style.transform = `translate3d(${-s.cur}px, 0, 0)`
        if (fillRef.current) fillRef.current.style.transform = `scaleX(${s.max > 0 ? s.cur / s.max : 1})`
        vp.classList.toggle('is-start', s.cur < 2)
        vp.classList.toggle('is-end', s.cur > s.max - 2)
        lastOffset = s.cur
    }

    const tick = () => {
        const s = st.current
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        s.cur += (s.tgt - s.cur) * (reduce ? 1 : EASE)
        if (Math.abs(s.tgt - s.cur) < 0.3) s.cur = s.tgt
        paint()
        s.raf = s.cur !== s.tgt ? requestAnimationFrame(tick) : null
    }

    const scrollBy = (d) => {
        const s = st.current
        s.tgt = Math.min(s.max, Math.max(0, s.tgt + d))
        setTip(null) // tooltip znika przy przewijaniu, żeby nie wisiał nad innym kaflem
        if (!s.raf) s.raf = requestAnimationFrame(tick)
    }

    useImperativeHandle(ref, () => ({
        scrollBy,
        atStart: () => st.current.tgt <= 1 && st.current.cur <= 2,
        pageSize: () => viewportRef.current?.clientWidth ?? 600,
    }))

    // Pomiar: ile da się przewinąć (szerokość galerii − szerokość okna).
    useEffect(() => {
        const measure = () => {
            const s = st.current, vp = viewportRef.current, stack = stackRef.current
            if (!vp || !stack) return
            s.max = Math.max(0, stack.scrollWidth - vp.clientWidth)
            s.cur = Math.min(s.cur, s.max)
            s.tgt = Math.min(s.tgt, s.max)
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
        const vp = viewportRef.current
        if (!el || !vp) return
        scrollBy(el.offsetLeft + el.offsetWidth / 2 - st.current.tgt - vp.clientWidth / 2)
    }

    // Tooltip przy kursorze — jeden handler na całą galerię.
    const onMove = (e) => {
        const tile = e.target.closest('.tile')
        if (!tile) return setTip(null)
        const { name, tags, line, cta, soon } = tile.dataset
        setTip({ x: e.clientX, y: e.clientY, name, tags, line, cta, soon: soon === 'true' })
    }

    return (
        <div className="projects side-pad">
            <div className="projects-main">
                <header className="projects-head">
                    {/* ręczny kerning: „j” w Doto stoi przy prawej krawędzi komórki, bez tego czyta się „/pro jects/” */}
                    <h2 className="projects-title h-display">/pro<span className="projects-title-j">j</span>ects/</h2>
                    {onUp && <button type="button" className="projects-up mono" onClick={onUp}>↑ intro</button>}
                </header>

                <div ref={viewportRef} className="tiles-viewport is-start">
                    <div ref={stackRef} className="tiles"
                         onMouseMove={onMove} onMouseLeave={() => setTip(null)} onFocus={onFocus}>
                        {items.map((it) => it.isLogo
                            ? <LogofolioTile key={it.key} logos={logos} />
                            : <ProjectTile key={it.key} project={it.data} />
                        )}
                        <ContactTile />
                    </div>
                </div>

                <div className="projects-progress" aria-hidden="true">
                    <span ref={fillRef} className="projects-progress-fill" />
                </div>
            </div>

            {/* portal: .home-track ma transform, więc position: fixed w środku liczyłby się od niego, a nie od ekranu */}
            {tip && createPortal(
                // przy prawej / dolnej krawędzi ekranu tooltip przeskakuje na drugą stronę kursora
                <div className={`tile-tip${tip.x > window.innerWidth - 360 ? ' is-left' : ''}${tip.y > window.innerHeight - 220 ? ' is-up' : ''}`}
                     style={{ left: tip.x, top: tip.y }} aria-hidden="true">
                    {tip.tags && <span className="tile-tip-tags">{tip.tags}</span>}
                    <span className="tile-tip-name h-display">{tip.name}</span>
                    {tip.line && <span className="tile-tip-line">{tip.line}</span>}
                    <span className="tile-tip-cta mono">{tip.cta ?? (tip.soon ? 'SOON' : 'SEE MORE →')}</span>
                </div>,
                document.body
            )}
        </div>
    )
}
