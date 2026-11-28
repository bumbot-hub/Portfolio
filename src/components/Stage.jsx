import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import gsap from 'gsap'
import { Flip } from 'gsap/Flip'
import Lightbox from './Lightbox.jsx'
import useMediaQuery from '../lib/useMediaQuery.js'
import './Stage.css'

gsap.registerPlugin(Flip)

// Scena z mockupami nośników (np. galeria HOTB 2026). Wszystko sterowane danymi — opis pól
// i jak ustawiać pozycje: src/pages/cases/hotb26Stage.js.
//
// Desktop: obiekty rozłożone na scenie 16:9. Hover = uniesienie + tooltip, klik = obiekt
//          przelatuje na środek (GSAP Flip) i otwiera się panel z opisem i „View file”.
// Telefon: pozioma karuzela kart (scroll-snap) z tymi samymi kontrolkami.
//
// items: tablica obiektów sceny, bg: tło sceny (ścieżka względem public/ albo null)

const BASE = import.meta.env.BASE_URL
const MOBILE = '(max-width: 860px)'                 // ten sam próg co reszta podstrony
const REDUCE = '(prefers-reduced-motion: reduce)'
const PARALLAX = 6                                  // maks. przesunięcie (px) obiektu z najbliższej warstwy
const OFFSET = 16                                   // odległość tooltipa od kursora

const pad = (n) => String(n).padStart(2, '0')
// tylko w handlerach / efektach (w renderze: useMediaQuery(REDUCE) — bezpieczne przy prerenderingu)
const reduced = () => typeof window !== 'undefined' && window.matchMedia(REDUCE).matches

// Obrazek albo placeholder w proporcjach docelowego mockupu.
function Img({ src, alt = '', label }) {
    return src
        ? <img className="stage-img" src={`${BASE}${src}`} alt={alt} draggable="false" />
        : <span className="stage-ph mono"><span>[{label}]</span></span>
}

const isVideo = (src) => /\.(mp4|webm)$/i.test(src ?? '')

// Ekran laptopa: GIF / wideo aktualnej zakładki (albo animowany placeholder z nazwą zakładki).
// Leży POD obrazkiem laptopa — mockup ma ekran wycięty do przezroczystości.
function Screen({ item, tab, playing }) {
    const ref = useRef(null)
    const s = item.screen ?? { x: 10, y: 6, w: 80, h: 74 }
    const t = item.tabs?.[tab]
    const src = t?.media
    useEffect(() => {
        const v = ref.current
        if (!v) return
        if (playing) v.play().catch(() => {})
        else v.pause()
    }, [playing, src])
    // +0.3% z każdej strony: krawędź animacji chowa się pod ramką ekranu
    const style = { left: `${s.x - 0.3}%`, top: `${s.y - 0.3}%`, width: `${s.w + 0.6}%`, height: `${s.h + 0.6}%` }
    return (
        <span className="stage-screen" style={style}>
            {!src && <span key={t?.label} className="stage-screen-ph mono"><span>{t?.label ?? 'screen'}</span></span>}
            {src && isVideo(src) && <video key={src} ref={ref} src={`${BASE}${src}`} muted loop playsInline autoPlay={playing} aria-hidden="true" />}
            {src && !isVideo(src) && <img key={src} src={`${BASE}${src}`} alt="" draggable="false" />}
        </span>
    )
}

// Sam wygląd obiektu (bez interakcji) — ten sam na scenie, w powiększeniu i na karcie.
function Visual({ item, tab = 0, playing = false, ry = 0, alt = '' }) {
    if (item.type === 'flip') {
        return (
            <span className="stage-vis stage-flip" style={{ '--ratio': item.ratio, '--ry': `${ry}deg` }}>
                <span className="stage-flip__inner">
                    <span className="stage-face"><Img src={item.image} alt={alt} label={`${item.title} · front`} /></span>
                    <span className="stage-face stage-face--back"><Img src={item.back} alt={alt && `${alt} (back)`} label={`${item.title} · back`} /></span>
                </span>
            </span>
        )
    }
    return (
        <span className={`stage-vis${item.type === 'laptop' ? ' stage-vis--laptop' : ''}`} style={{ '--ratio': item.ratio }}>
            {item.type === 'laptop' && <Screen item={item} tab={tab} playing={playing} />}
            <Img src={item.image} alt={alt} label={item.title} />
        </span>
    )
}

// Stan jednego obiektu: obrót karty, zakładka laptopa, odtwarzanie wideo.
function useItemState() {
    const [ry, setRy] = useState(0)
    const [tab, setTab] = useState(0)
    const [playing, setPlaying] = useState(() => !reduced())   // reduced motion = wideo startuje zatrzymane
    return { ry, setRy, tab, setTab, playing, setPlaying }
}

// Kontrolki zależne od typu: Flip albo zakładki + pauza.
function Controls({ item, st }) {
    if (item.type === 'flip') {
        return (
            <div className="stage-controls">
                <button type="button" className="stage-btn mono" onClick={() => st.setRy((r) => Math.round(r / 180) * 180 + 180)}>
                    Flip ↻
                </button>
            </div>
        )
    }
    if (item.type === 'laptop' && item.tabs?.length) {
        return (
            <div className="stage-controls">
                <div className="stage-tabs" role="tablist" aria-label={`${item.title}: screen`}>
                    {item.tabs.map((t, i) => (
                        <button key={t.label} type="button" role="tab" aria-selected={st.tab === i}
                                className="stage-tab mono" onClick={() => st.setTab(i)}>
                            {t.label}
                        </button>
                    ))}
                </div>
                {/* pauza tylko dla wideo — GIF-a nie da się zatrzymać */}
                {isVideo(item.tabs[st.tab]?.media) && (
                    <button type="button" className="stage-tab stage-tab--icon mono" onClick={() => st.setPlaying((p) => !p)}
                            aria-label={st.playing ? 'Pause video' : 'Play video'}>
                        {st.playing ? '❚❚' : '▶'}
                    </button>
                )}
            </div>
        )
    }
    return null
}

// Powiększony obiekt w dialogu (desktop). key = indeks, więc stan zeruje się przy każdym otwarciu.
function OpenView({ item, index, count, objRef, panelRef, onClose, onViewFile }) {
    const st = useItemState()
    const drag = useRef(null)
    const [dragging, setDragging] = useState(false)

    // flip: obrót także przeciągnięciem w poziomie; po puszczeniu karta dociąga do najbliższej strony
    const dragProps = item.type === 'flip' ? {
        onPointerDown: (e) => {
            drag.current = { x: e.clientX, ry: st.ry }
            e.currentTarget.setPointerCapture(e.pointerId)
            setDragging(true)
        },
        onPointerMove: (e) => { if (drag.current) st.setRy(drag.current.ry + (e.clientX - drag.current.x) * 0.6) },
        onPointerUp: () => {
            drag.current = null
            setDragging(false)
            st.setRy((r) => Math.round(r / 180) * 180)
        },
        onPointerCancel: () => { drag.current = null; setDragging(false) },
    } : {}

    return (
        <div className="stage-open" onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
            <div className="stage-open__media" onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
                <div ref={objRef} data-flip-id={item.id}
                     className={`stage-open__obj${item.type === 'flip' ? ' is-flip' : ''}${dragging ? ' is-dragging' : ''}`}
                     style={{ '--ratio': item.ratio }} {...dragProps}>
                    <Visual item={item} tab={st.tab} playing={st.playing} ry={st.ry} alt={item.title} />
                </div>
            </div>

            <aside ref={panelRef} className="stage-panel">
                <p className="stage-panel__num mono">{pad(index + 1)} / {pad(count)}</p>
                <h3 id="stage-dialog-title" className="stage-panel__title h-display">{item.title}</h3>
                <p className="stage-panel__caption">{item.caption}</p>
                {item.credit && <p className="stage-panel__credit mono">{item.credit}</p>}
                <Controls item={item} st={st} />
                <button type="button" className="stage-btn stage-btn--file mono" onClick={onViewFile}>View file →</button>
            </aside>

            <button type="button" className="stage-close mono" onClick={onClose} aria-label="Close">×</button>
        </div>
    )
}

// Karta w karuzeli (telefon).
function MobileCard({ item, index, onOpen }) {
    const st = useItemState()
    return (
        <article className="stage-m__card" data-stage-item data-z={index}>
            <button type="button" className="stage-m__media" onClick={onOpen} aria-label={`View file: ${item.title}`}>
                <Visual item={item} tab={st.tab} playing={st.playing} ry={st.ry} />
            </button>
            <h3 className="stage-m__title mono">{item.title}</h3>
            <p className="stage-m__caption">{item.caption}</p>
            <Controls item={item} st={st} />
        </article>
    )
}

export default function Stage({ items, bg = null, ...rest }) {
    const mobile = useMediaQuery(MOBILE)
    const reduce = useMediaQuery(REDUCE)
    // portal do document.body dopiero w przeglądarce (przy prerenderingu nie ma document)
    const [mounted, setMounted] = useState(false)
    useEffect(() => setMounted(true), [])
    const count = items.length
    const maxZ = Math.max(...items.map((it) => it.z ?? 1))

    const [open, setOpen] = useState(null)     // indeks obiektu w powiększeniu
    const [file, setFile] = useState(null)     // indeks pliku w Lightboxie
    const [tip, setTip] = useState(null)       // indeks obiektu z tooltipem
    const [active, setActive] = useState(0)    // karta na środku karuzeli

    const sceneRef = useRef(null)
    const tipRef = useRef(null)
    const dialogRef = useRef(null)
    const objRef = useRef(null)
    const panelRef = useRef(null)
    const trackRef = useRef(null)
    const visRefs = useRef([])                 // wygląd obiektów na scenie (źródło/cel animacji Flip)
    const btnRefs = useRef([])
    const flipState = useRef(null)
    const closing = useRef(false)

    const photos = items.map((it) => ({ src: it.flat, alt: it.title, caption: `${it.title} — ${it.caption}` }))

    // ---------- otwieranie / zamykanie ----------
    const openItem = (i) => {
        setTip(null)
        flipState.current = Flip.getState(visRefs.current[i])
        setOpen(i)
    }

    useLayoutEffect(() => {
        if (open === null) return
        const d = dialogRef.current
        if (d && !d.open) d.showModal()
        if (reduced()) return
        if (flipState.current && objRef.current) {
            Flip.from(flipState.current, { targets: objRef.current, duration: 0.65, ease: 'power3.inOut', scale: true })
        }
        if (panelRef.current) gsap.from(panelRef.current, { opacity: 0, x: 24, duration: 0.45, delay: 0.3, ease: 'power2.out', clearProps: 'transform,opacity' })
    }, [open])

    const finishClose = (i) => {
        const d = dialogRef.current
        d?.classList.remove('is-closing')
        if (d?.open) d.close()
        closing.current = false
        setOpen(null)
        btnRefs.current[i]?.focus()            // fokus wraca na obiekt
    }

    const close = () => {
        if (open === null || closing.current) return
        closing.current = true
        const i = open
        const target = visRefs.current[i]
        if (reduced() || !objRef.current || !target) return finishClose(i)
        dialogRef.current?.classList.add('is-closing')
        gsap.to(panelRef.current, { opacity: 0, duration: 0.2 })
        Flip.fit(objRef.current, target, { duration: 0.5, ease: 'power3.inOut', scale: true, onComplete: () => finishClose(i) })
    }

    // ---------- paralaksa i tooltip (desktop) ----------
    const onSceneMove = (e) => {
        if (e.pointerType !== 'mouse' || reduced()) return
        const r = sceneRef.current.getBoundingClientRect()
        sceneRef.current.style.setProperty('--mx', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3))
        sceneRef.current.style.setProperty('--my', (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3))
    }
    const onSceneLeave = () => {
        sceneRef.current?.style.setProperty('--mx', 0)
        sceneRef.current?.style.setProperty('--my', 0)
        setTip(null)
    }
    // pozycja tooltipa ustawiana w stylu — bez re-renderu przy każdym ruchu myszy
    const placeTip = (x, y) => {
        const el = tipRef.current
        if (!el) return
        const w = el.offsetWidth, h = el.offsetHeight
        const left = x + OFFSET + w > window.innerWidth - 8 ? x - OFFSET - w : x + OFFSET
        const top = y + OFFSET + h > window.innerHeight - 8 ? y - OFFSET - h : y + OFFSET
        el.style.transform = `translate(${left}px, ${top}px)`
    }

    // ---------- karuzela (telefon): która karta jest na środku ----------
    const onTrackScroll = () => {
        const t = trackRef.current
        if (!t || !t.children.length) return
        const first = t.children[0]
        const step = first.offsetWidth + parseFloat(getComputedStyle(t).columnGap || 0)
        setActive(Math.min(count - 1, Math.max(0, Math.round(t.scrollLeft / step))))
    }

    const lightbox = <Lightbox photos={photos} index={file} onChange={setFile} onClose={() => setFile(null)} />

    if (mobile) {
        return (
            <>
                <div className="stage-m" {...rest}>
                    <div ref={trackRef} className="stage-m__track" onScroll={onTrackScroll}>
                        {items.map((it, i) => <MobileCard key={it.id} item={it} index={i} onOpen={() => setFile(i)} />)}
                    </div>
                    <p className="stage-m__count mono" aria-live="polite">{pad(active + 1)} / {pad(count)}</p>
                </div>
                {lightbox}
            </>
        )
    }

    const current = open !== null ? items[open] : null
    const tipItem = tip !== null ? items[tip] : null

    return (
        <>
            <div ref={sceneRef} className="stage" {...rest}
                 style={bg ? { backgroundImage: `url(${BASE}${bg})` } : undefined}
                 onPointerMove={onSceneMove} onPointerLeave={onSceneLeave}>
                {items.map((it, i) => (
                    <div key={it.id}
                         className={`stage__item${open === i ? ' is-open' : ''}`}
                         data-stage-item data-z={it.z ?? 1} data-drop={(it.z ?? 1) === maxZ || undefined}
                         style={{ '--ix': it.x, '--iy': it.y, '--iw': it.w, '--iz': it.z ?? 1, '--depth': (it.z ?? 1) / maxZ, '--rot': it.rot ?? 0 }}>
                        <div className="stage__layer">
                            <button
                                ref={(el) => { btnRefs.current[i] = el }}
                                type="button" className="stage__btn" aria-label={it.title}
                                onClick={() => openItem(i)}
                                onPointerEnter={(e) => { if (e.pointerType === 'mouse') { setTip(i); placeTip(e.clientX, e.clientY) } }}
                                onPointerMove={(e) => { if (e.pointerType === 'mouse') placeTip(e.clientX, e.clientY) }}
                                onPointerLeave={() => setTip(null)}
                            >
                                <span ref={(el) => { visRefs.current[i] = el }} data-flip-id={it.id} className="stage__vis">
                                    <Visual item={it} playing={!reduce} />
                                </span>
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {/* portal: tooltip liczony od ekranu, nie od przodków z transformacją */}
            {mounted && createPortal(
                <div ref={tipRef} className={`stage-tip${tipItem ? ' is-visible' : ''}`} aria-hidden="true">
                    {tipItem && (
                        <>
                            <span className="stage-tip__name mono">{pad(tip + 1)} · {tipItem.title}</span>
                            <span className="stage-tip__cta h-display">OPEN →</span>
                        </>
                    )}
                </div>,
                document.body
            )}

            <dialog
                ref={dialogRef} className="stage-dialog" aria-labelledby="stage-dialog-title"
                onCancel={(e) => { e.preventDefault(); close() }}                 // Esc → animowane zamknięcie
                onClose={() => { if (!closing.current && open !== null) setOpen(null) }}
                onClick={(e) => { if (e.target === e.currentTarget) close() }}
            >
                {current && (
                    <OpenView
                        key={open} item={current} index={open} count={count}
                        objRef={objRef} panelRef={panelRef}
                        onClose={close} onViewFile={() => setFile(open)}
                    />
                )}
            </dialog>

            {lightbox}
        </>
    )
}
