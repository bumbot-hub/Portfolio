import { useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import './ExplodedPoster.css'

gsap.registerPlugin(ScrollTrigger)

// Plakat „rozłożony na warstwy” — dane i instrukcja eksportu warstw: src/pages/cases/hotb26Layers.js
//
// Desktop: sekcja przykleja się do ekranu, a animacja idzie za scrollem (ScrollTrigger + scrub):
//   1. płaski plakat → 2. obrót do widoku izometrycznego → 3. warstwy rozjeżdżają się w górę
//   → 4. po kolei podświetla się każda warstwa (lista po prawej) → 5. plakat składa się z powrotem.
// Telefon i prefers-reduced-motion: bez przyklejania — statyczny widok rozłożony + lista pod spodem.
//
// Strojenie (wszystko poniżej):
const PIN_LENGTH = 3.5   // ile wysokości ekranu trwa cała sekwencja (dłużej = wolniej)
const TILT = 56          // pochylenie w widoku izometrycznym (rotateX, stopnie)
const SPIN = -38         // obrót w płaszczyźnie plakatu (rotateZ, stopnie)
const ISO_SCALE = 0.74   // zmniejszenie w widoku izometrycznym
const DIM = 0.18         // krycie warstw, które nie są podświetlone

const BASE = import.meta.env.BASE_URL
const pad = (n) => String(n).padStart(2, '0')

// head:  treść nad plakatem, która zostaje na ekranie przez całą animację (np. nagłówek)
// intro: tekst pod nagłówkiem, widoczny na starcie — zwija się, gdy plakat zaczyna się obracać,
//        a plakat rośnie w zwolnione miejsce (na telefonie zostaje normalnie)
export default function ExplodedPoster({ poster, layers, head = null, intro = null }) {
    const rootRef = useRef(null)
    const stackRef = useRef(null)
    const layerRefs = useRef([])
    const flatRef = useRef(null)
    const listRef = useRef(null)
    const introRef = useRef(null)
    const [active, setActive] = useState(-1)   // podświetlona warstwa (-1 = żadna)
    const [mode, setMode] = useState('pin')    // 'pin' (desktop) albo 'static' (telefon / reduced motion)

    const n = layers.length
    const showFlat = poster.flat && layers.some((l) => !l.image)

    useLayoutEffect(() => {
        const root = rootRef.current, stack = stackRef.current
        if (!root || !stack) return
        const mm = gsap.matchMedia()

        mm.add({
            pin: '(min-width: 861px) and (prefers-reduced-motion: no-preference)',
            still: '(max-width: 860px), (prefers-reduced-motion: reduce)',
        }, (ctx) => {
            if (!ctx.conditions.pin) { setMode('static'); return }
            setMode('pin')

            const els = layerRefs.current.filter(Boolean)
            const state = { act: 0, focus: 0 }
            let last = -1
            // krycie warstw: podświetlona = 1, sąsiednie płynnie przechodzą, reszta przygaszona
            const paintFocus = () => {
                els.forEach((el, i) => {
                    const w = Math.max(0, 1 - Math.abs(state.act - i))
                    el.style.opacity = 1 - state.focus * (1 - DIM) * (1 - w)
                })
                const a = state.focus > 0.5 ? Math.round(state.act) : -1
                if (a !== last) { last = a; setActive(a) }
            }

            gsap.set(stack, { '--rx': 0, '--rz': 0, '--s': 1, '--e': 0 })
            gsap.set(listRef.current, { opacity: 0 })

            // Tło w kratkę (.blueprint) stoi w miejscu, gdy plakat jest przyklejony.
            // Długość sekwencji = wielokrotność dużego oczka kratki, a pozycja tła liczona od początku
            // sekwencji — dzięki temu przy włączaniu i wyłączaniu kratka nie przeskakuje.
            const bg = root.closest('.blueprint')
            const cell = bg ? parseFloat(getComputedStyle(bg).backgroundSize) || 80 : 1
            const freezeBg = (self) => {
                if (!bg) return
                if (self.isActive) {
                    const top = bg.getBoundingClientRect().top + window.scrollY - self.start
                    bg.style.backgroundAttachment = 'fixed'
                    bg.style.backgroundPosition = `0 ${((top % cell) + cell) % cell}px`
                } else {
                    bg.style.backgroundAttachment = ''
                    bg.style.backgroundPosition = ''
                }
            }

            const tl = gsap.timeline({
                defaults: { ease: 'none' },
                scrollTrigger: {
                    trigger: root,
                    start: () => `top top+=${parseFloat(getComputedStyle(root).getPropertyValue('--nav-h')) || 72}`,
                    end: () => `+=${Math.round((window.innerHeight * PIN_LENGTH) / cell) * cell}`,
                    pin: true,
                    pinSpacing: true,   // jawnie: w rodzicu flex GSAP domyślnie wyłącza odstęp i treść wjeżdża na plakat
                    scrub: 0.6,
                    invalidateOnRefresh: true,
                    onToggle: freezeBg,
                    onRefresh: freezeBg,
                },
            })

            // 1. obrót do widoku izometrycznego, płaski plakat znika
            // 0. wstęp się zwija — plakat (wysokość z wolnego miejsca) płynnie rośnie
            if (introRef.current) tl.to(introRef.current, { height: 0, paddingTop: 0, opacity: 0, duration: 1.2, ease: 'power1.inOut' }, 0)
            tl.to(stack, { '--rx': TILT, '--rz': SPIN, '--s': ISO_SCALE, duration: 1.5, ease: 'power1.inOut' }, 0)
            if (flatRef.current) tl.to(flatRef.current, { opacity: 0, duration: 0.8 }, 0.7)
            // 2. warstwy rozjeżdżają się, pojawia się lista
            tl.to(stack, { '--e': 1, duration: 1.5, ease: 'power2.out' }, 1.5)
            tl.to(listRef.current, { opacity: 1, duration: 0.8 }, 2)
            // 3. podświetlanie warstw po kolei
            tl.to(state, { focus: 1, duration: 0.4, onUpdate: paintFocus }, 3)
            tl.to(state, { act: n - 1, duration: 5, onUpdate: paintFocus }, 3.2)
            tl.to(state, { focus: 0, duration: 0.4, onUpdate: paintFocus }, 8.2)
            // 4. składanie z powrotem
            tl.to(listRef.current, { opacity: 0, duration: 0.6 }, 8.6)
            tl.to(stack, { '--e': 0, duration: 1, ease: 'power2.in' }, 8.6)
            tl.to(stack, { '--rx': 0, '--rz': 0, '--s': 1, duration: 1.2, ease: 'power1.inOut' }, 9.2)
            if (flatRef.current) tl.to(flatRef.current, { opacity: 1, duration: 0.6 }, 9.8)

            return () => {
                els.forEach((el) => { el.style.opacity = '' })
                if (bg) { bg.style.backgroundAttachment = ''; bg.style.backgroundPosition = '' }
                setActive(-1)
            }
        })

        return () => mm.revert()
    }, [n])

    const ratio = poster.width / poster.height

    return (
        <div ref={rootRef} className={`xp xp--${mode}`}>
            {(head || intro) && (
                <div className="xp__head">
                    {head}
                    {intro && <div ref={introRef} className="xp__intro">{intro}</div>}
                </div>
            )}
            <div className="xp__body">
            <div className="xp__scene" aria-hidden="true">
                <div ref={stackRef} className="xp__stack" style={{ '--ratio': ratio, '--n': n }}>
                    {layers.map((l, i) => (
                        <div key={l.id} ref={(el) => { layerRefs.current[i] = el }}
                             className={`xp__layer${i === 0 ? ' xp__layer--base' : ''}${active === i ? ' is-active' : ''}`}
                             style={{ '--i': i }}>
                            {l.image
                                ? <img src={`${BASE}${l.image}`} alt="" draggable="false" />
                                : <span className="xp__ph mono">[ {pad(i + 1)} · {l.title} ]</span>}
                        </div>
                    ))}
                    {showFlat && (
                        <div ref={flatRef} className="xp__layer xp__flat" style={{ '--i': n }}>
                            <img src={`${BASE}${poster.flat}`} alt="" draggable="false" />
                        </div>
                    )}
                </div>
            </div>

            <ol ref={listRef} className="xp__list" aria-label={`${poster.alt}: layers`}>
                {layers.map((l, i) => (
                    <li key={l.id} className={`xp__item${active === i ? ' is-active' : ''}`}>
                        <span className="xp__num mono">{pad(i + 1)}</span>
                        <span className="xp__text">
                            <span className="xp__title mono">{l.title}</span>
                            <span className="xp__note">{l.note}</span>
                        </span>
                    </li>
                ))}
            </ol>
            </div>
        </div>
    )
}
