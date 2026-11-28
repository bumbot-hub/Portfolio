import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import Hero from '../components/Hero.jsx'
import ProjectTiles from '../components/ProjectTiles.jsx'
import { projects, logofolio, homeGrid } from '../data/projects.js'
import './Home.css'

// Strona główna = dwie sekcje na cały ekran (hero, projekty). Dokument się nie przewija:
// kółko / dotyk / klawisze przełączają sekcję, a w sekcji projektów przesuwają galerię kafli w poziomie.
// Powrót do hero: kolejny ruch wstecz (w górę / w lewo), gdy galeria stoi na początku, „↑ intro”, „Kamil Kula” w menu albo klawisz Home.

const SECTION_MS = 1000   // czas przejścia hero ↔ projekty (zgodny z Home.css)
const GESTURE_GAP = 180   // ms ciszy kółka = koniec gestu (trackpad wysyła „bezwładność” jeszcze długo)
const LINE = 80           // krok strzałek ↑/↓ w px

export default function Home() {
    const { hash, key } = useLocation()
    const navigate = useNavigate()
    // Start zawsze od hero (tak wygląda prerenderowany HTML), a wejście prosto na #projects
    // przełącza sekcję w useLayoutEffect niżej — przed pierwszym odmalowaniem, bez animacji.
    const [section, setSection] = useState(0)
    const [ready, setReady] = useState(false) // pierwsza klatka bez animacji (np. wejście prosto na #projects)
    const hashSynced = useRef(false)
    const sectionRef = useRef(section)
    const lockUntil = useRef(0)
    const tiles = useRef(null)
    sectionRef.current = section

    // …i odwrotnie: aktualna sekcja trafia do adresu (menu podświetla „Projects”, „wstecz” wraca do kafli).
    useEffect(() => {
        // pierwsze uruchomienie pomijamy: sekcja z adresu jest dopiero ustawiana w useLayoutEffect
        if (!hashSynced.current) { hashSynced.current = true; return }
        const want = section === 1 ? '#projects' : ''
        if (hash !== want) navigate({ hash: want }, { replace: true })
    }, [section]) // eslint-disable-line react-hooks/exhaustive-deps

    // Blokujemy natywny scroll dokumentu tylko na czas bycia na stronie głównej.
    useLayoutEffect(() => {
        document.documentElement.classList.add('is-fullpage')
        window.scrollTo(0, 0)
        if (hash === '#projects') setSection(1)
        const id = requestAnimationFrame(() => setReady(true))
        return () => {
            document.documentElement.classList.remove('is-fullpage')
            cancelAnimationFrame(id)
        }
    }, [])

    useEffect(() => {
        // Zmiana sekcji z blokadą na czas animacji. Zwraca true, jeśli się udała.
        const switchTo = (s) => {
            const now = performance.now()
            if (now < lockUntil.current || sectionRef.current === s) return false
            lockUntil.current = now + SECTION_MS
            setSection(s)
            return true
        }
        const locked = () => performance.now() < lockUntil.current

        // ---- kółko / trackpad ----
        // Jeden gest = co najwyżej jedna zmiana sekcji (trackpad nie przeskakuje od razu do przewijania kafli).
        // Powrót do hero tylko gestem w górę, który ZACZĄŁ się, gdy siatka już stała na początku —
        // samo dojechanie do początku nie wyrzuca od razu z sekcji.
        let acc = 0, lastT = 0, consumed = false, startedAtStart = false
        const onWheel = (e) => {
            if (e.ctrlKey) return                    // zoom przeglądarki
            e.preventDefault()
            const now = performance.now()
            // pion i poziom (trackpad) robią to samo: dalej = w dół / w prawo
            const raw = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
            const dy = raw * (e.deltaMode === 1 ? 16 : 1)
            if (now - lastT > GESTURE_GAP) {
                consumed = false; acc = 0
                startedAtStart = tiles.current?.atStart() ?? true
            }
            lastT = now
            if (consumed || locked()) return

            if (sectionRef.current === 0) {
                acc += dy
                if (acc > 30 && switchTo(1)) consumed = true
            } else if (startedAtStart && dy < 0) {
                acc += dy
                if (acc < -30 && switchTo(0)) consumed = true
            } else {
                tiles.current?.scrollBy(dy)
            }
        }

        // ---- dotyk: ruch w poziomie przesuwa galerię za palcem (po puszczeniu leci jeszcze chwilę),
        //      ruch w pionie zmienia sekcję. Oś wybieramy na początku gestu.
        let touch = null   // { x, y, lastX, lastY, lastT, v, axis, atStart }
        const onTouchStart = (e) => {
            const { clientX: x, clientY: y } = e.touches[0]
            touch = { x, y, lastX: x, lastY: y, lastT: performance.now(), v: 0, axis: null, atStart: tiles.current?.atStart() ?? true }
        }
        const onTouchMove = (e) => {
            if (!touch) return
            e.preventDefault()                       // bez pull-to-refresh i przewijania dokumentu
            const { clientX: x, clientY: y } = e.touches[0], now = performance.now()
            if (!touch.axis && Math.hypot(x - touch.x, y - touch.y) > 8) {
                touch.axis = Math.abs(x - touch.x) > Math.abs(y - touch.y) ? 'x' : 'y'
            }
            if (touch.axis === 'x') {
                const d = touch.lastX - x
                touch.v = d / Math.max(1, now - touch.lastT)
                if (sectionRef.current === 1 && !locked()) tiles.current?.scrollBy(d)
            }
            touch.lastX = x; touch.lastY = y; touch.lastT = now
        }
        const onTouchEnd = () => {
            if (!touch) return
            const dy = touch.y - touch.lastY       // > 0 = palec w górę
            if (touch.axis === 'y') {
                if (sectionRef.current === 0) { if (dy > 40) switchTo(1) }
                else if (dy < -40) switchTo(0)     // przeciągnięcie w dół = powrót do hero
            } else if (touch.axis === 'x' && sectionRef.current === 1) {
                tiles.current?.scrollBy(touch.v * 220)   // bezwładność
            }
            touch = null
        }

        // ---- klawiatura ----
        const onKey = (e) => {
            if (e.altKey || e.ctrlKey || e.metaKey) return
            if (e.target.closest?.('input, textarea, select, [contenteditable]')) return
            const page = (tiles.current?.pageSize() ?? 600) * 0.8
            const map = {
                ArrowDown: LINE, ArrowRight: LINE, ArrowUp: -LINE, ArrowLeft: -LINE,
                PageDown: page, PageUp: -page, ' ': e.shiftKey ? -page : page,
            }
            if (e.key in map) {
                e.preventDefault()
                const d = map[e.key]
                if (sectionRef.current === 0) { if (d > 0) switchTo(1) }
                else if (d < 0 && tiles.current?.atStart()) switchTo(0)
                else tiles.current?.scrollBy(d)
            } else if (e.key === 'Home') {
                e.preventDefault(); switchTo(0)
            } else if (e.key === 'End') {
                e.preventDefault(); switchTo(1)
            }
        }

        window.addEventListener('wheel', onWheel, { passive: false })
        window.addEventListener('touchstart', onTouchStart, { passive: true })
        window.addEventListener('touchmove', onTouchMove, { passive: false })
        window.addEventListener('touchend', onTouchEnd)
        window.addEventListener('keydown', onKey)
        return () => {
            window.removeEventListener('wheel', onWheel)
            window.removeEventListener('touchstart', onTouchStart)
            window.removeEventListener('touchmove', onTouchMove)
            window.removeEventListener('touchend', onTouchEnd)
            window.removeEventListener('keydown', onKey)
        }
    }, [])

    return (
        <main className={`home${ready ? '' : ' no-anim'}`} data-section={section}>
            <div className="home-track">
                <section className={`home-section home-section--hero${section === 0 ? ' is-active' : ''}`}
                         onFocus={() => setSection(0)}>
                    <Hero />
                </section>
                <section id="projects" className={`home-section home-section--projects${section === 1 ? ' is-active' : ''}`}
                         aria-label="Projects" onFocus={() => setSection(1)}>
                    <ProjectTiles ref={tiles} projects={projects} logos={logofolio} order={homeGrid} onUp={() => setSection(0)} />
                </section>
            </div>
            <button type="button" className={`home-hint mono${section === 0 ? '' : ' is-hidden'}`}
                    onClick={() => setSection(1)} tabIndex={-1} aria-hidden="true">
                scroll ↓
            </button>
        </main>
    )
}
