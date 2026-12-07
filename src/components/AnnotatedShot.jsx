import { useEffect, useId, useRef, useState } from 'react'
import './AnnotatedShot.css'

// Zrzut ekranu z numerowanymi znacznikami + opisy.
//
// src:    ścieżka względem public/ (np. 'images/neuro-randki/old-home.webp'); null = placeholder
// alt:    opis obrazu (też tekst placeholdera)
// ratio:  proporcje obrazu, np. '16/10'
// notes:  [{ x, y, text, side? }] — x/y = pozycja znacznika w % szerokości/wysokości obrazu; text = string albo JSX;
//         side ('left' | 'right', tylko popover) = po której stronie znacznika otwiera się kafelek (domyślnie prawa, przy prawej krawędzi lewa)
// layout: 'side'    → lista opisów obok obrazu (telefon: pod spodem); najechanie na znacznik podświetla opis i odwrotnie
//         'popover' → sam obraz; kliknięcie znacznika otwiera obok niego kafelek z opisem
//                     (ponowne kliknięcie, Esc albo klik poza obrazem zamyka). Telefon: kafelek pod obrazem.
// frame:  opcjonalny komponent-ramka (np. BrowserFrame / WindowFrame z ScreenFrame.jsx), w który zostanie owinięty obraz
export default function AnnotatedShot({ src, alt, ratio = '16/10', notes = [], frame: Frame, layout = 'side' }) {
    const [active, setActive] = useState(null)
    const id = useId()
    const rootRef = useRef(null)
    const popover = layout === 'popover'

    // popover: zamykanie Esc i kliknięciem poza zrzutem
    useEffect(() => {
        if (!popover || active === null) return
        const onKey = (e) => { if (e.key === 'Escape') setActive(null) }
        const onDown = (e) => { if (!rootRef.current?.contains(e.target)) setActive(null) }
        document.addEventListener('keydown', onKey)
        document.addEventListener('pointerdown', onDown)
        return () => {
            document.removeEventListener('keydown', onKey)
            document.removeEventListener('pointerdown', onDown)
        }
    }, [popover, active])

    const pinProps = (i) => popover
        ? {
            onClick: () => setActive((a) => (a === i ? null : i)),
            'aria-expanded': active === i,
            'aria-controls': `${id}-pop`,
        }
        : {
            onMouseEnter: () => setActive(i), onMouseLeave: () => setActive(null),
            onFocus: () => setActive(i), onBlur: () => setActive(null),
            'aria-describedby': `${id}-${i}`,
        }

    const note = active !== null ? notes[active] : null
    // kafelek po tej stronie znacznika, gdzie jest więcej miejsca; w pionie od góry albo od dołu
    const popStyle = note && {
        top: `${note.y}%`,
        ...((note.side ?? (note.x > 70 ? 'left' : 'right')) === 'left' ? { right: `calc(${100 - note.x}% + 26px)` } : { left: `calc(${note.x}% + 26px)` }),
        transform: note.y > 60 ? 'translateY(calc(-100% + 18px))' : 'translateY(-18px)',
    }

    const shot = (
        <div className="ashot__img" style={{ aspectRatio: ratio }}>
            {src
                ? <img src={`${import.meta.env.BASE_URL}${src}`} alt={alt} loading="lazy" />
                : <span className="ashot__ph mono">[{alt}]</span>}
            {notes.map((n, i) => (
                <button
                    key={i} type="button"
                    className={`ashot__pin mono${active === i ? ' is-active' : ''}${popover && active === null ? ' is-idle' : ''}`}
                    style={{ left: `${n.x}%`, top: `${n.y}%` }}
                    aria-label={`Note ${i + 1}`}
                    {...pinProps(i)}
                >{i + 1}</button>
            ))}
            {popover && note && (
                <div className="ashot__pop ashot__pop--float" style={popStyle} role="note" key={active}>
                    <span className="ashot__num mono" aria-hidden="true">{active + 1}</span>
                    <span>{note.text}</span>
                </div>
            )}
        </div>
    )

    if (popover) {
        return (
            <figure className="ashot ashot--popover" ref={rootRef}>
                <div className="ashot__media">{Frame ? <Frame>{shot}</Frame> : shot}</div>
                <div id={`${id}-pop`} className="ashot__pop ashot__pop--below" aria-live="polite">
                    {note
                        ? <><span className="ashot__num mono" aria-hidden="true">{active + 1}</span><span>{note.text}</span></>
                        : <span className="ashot__hint mono">tap a number_</span>}
                </div>
            </figure>
        )
    }

    return (
        <figure className={`ashot ashot--${layout}`}>
            <div className="ashot__media">{Frame ? <Frame>{shot}</Frame> : shot}</div>
            <ol className="ashot__notes">
                {notes.map((n, i) => (
                    <li
                        key={i} id={`${id}-${i}`}
                        className={`ashot__note${active === i ? ' is-active' : ''}`}
                        onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)}
                    >
                        <span className="ashot__num mono" aria-hidden="true">{i + 1}</span>
                        <span>{n.text}</span>
                    </li>
                ))}
            </ol>
        </figure>
    )
}
