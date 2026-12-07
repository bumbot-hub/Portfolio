import { useState } from 'react'
import { Link } from 'react-router-dom'
import MediaBlock from '../../components/MediaBlock.jsx'
import BeforeAfter from '../../components/BeforeAfter.jsx'
import AnnotatedShot from '../../components/AnnotatedShot.jsx'
import DirectionCard from '../../components/DirectionCard.jsx'
import { WindowFrame } from '../../components/ScreenFrame.jsx'
import useCaseAnimations from '../../lib/useCaseAnimations.js'
// Space Mono tylko dla tej podstrony (trafia do jej osobnego chunka). Space Grotesk jest już w main.jsx.
// Odkomentuj po: npm i @fontsource/space-mono
// import '@fontsource/space-mono/400.css'
// import '@fontsource/space-mono/700.css'
import './brainPalette.css'

// Podstrona case study: Brain Palette (identyfikacja + UI, w toku).
// Obrazki: public/images/brain-palette/ → wpisz ścieżkę w src, np. 'images/brain-palette/old-menu.webp'.
// null = placeholder w docelowych proporcjach z nazwą elementu.
// <mark className="todo-mark">[…]</mark> = do uzupełnienia; gdy wpiszesz treść, usuń znacznik.

const T = ({ children }) => <mark className="todo-mark">{children}</mark>

// „02 The starting point” — stare menu (zrzut okna aplikacji na PC, 16:10) ze znacznikami (x / y w % obrazu).
const oldMenu = {
    src: './images/brain-palette/old_homepage.png', alt: 'Old main menu',
    notes: [
        { x: 25, y: 20, text: <T>[PROBLEM 1]</T> },
        { x: 70, y: 50, text: <T>[PROBLEM 2]</T> },
        { x: 40, y: 82, text: <T>[PROBLEM 3]</T> },
    ],
}

// „03 Direction” — moodboard (mała siatka). Inspiracja: sprzęt Teenage Engineering (hardware).
const moodboard = [
    { src: null, label: 'moodboard 1' },
    { src: null, label: 'moodboard 2' },
    { src: null, label: 'moodboard 3' },
    { src: null, label: 'moodboard 4' },
    { src: null, label: 'moodboard 5' },
    { src: null, label: 'moodboard 6' },
]

// Ciepłe szarości UI. preview = kolor próbki na stronie, dopóki nie wpiszesz hex (wtedy próbka bierze hex).
const greys = [
    { name: 'Grey 100', hex: null, preview: '#F3F1EC' },
    { name: 'Grey 200', hex: null, preview: '#E4E0D8' },
    { name: 'Grey 400', hex: null, preview: '#B9B3A8' },
    { name: 'Grey 600', hex: null, preview: '#7A746A' },
    { name: 'Grey 900', hex: null, preview: '#26241F' },
]

const rejected = [
    { src: null, name: 'Glass + noisy gradient', reason: <T>[WHY IT WAS REJECTED]</T> },
    { src: null, name: 'Watercolour tin', reason: 'It ended up looking like a radio.' },
]

// „05 UI” — dwa warianty menu głównego.
const menuVariants = [
    { src: null, label: 'Variant 1', name: 'Basic', alt: 'Main menu — variant 1, basic' },
    { src: null, label: 'Variant 2', name: 'Painter’s palette', alt: 'Main menu — variant 2, with a painter’s palette' },
]

// „06 Designing for an experiment” — ograniczenie z badania → odpowiedź UI.
const constraints = [
    { need: 'The colour shown in the experiment has to be the only colour on screen.', answer: 'A fully achromatic UI in warm greys, with no blue accent.' },
    { need: <T>[CONSTRAINT 2]</T>, answer: <T>[HOW THE UI RESPONDS]</T> },
    { need: <T>[CONSTRAINT 3]</T>, answer: <T>[HOW THE UI RESPONDS]</T> },
]

export default function BrainPalette() {
    const ref = useCaseAnimations()
    const [variant, setVariant] = useState(0)

    return (
        <article className="bp" ref={ref}>
            {/* ---------- Hero ---------- */}
            <header className="bp-hero">
                <div className="bp-hero-inner" data-anim="hero">
                    <Link to="/#projects" className="page-back mono" aria-label="Back to all projects">&lt;</Link>
                    <h1 className="bp-title" data-anim="scramble">Brain Palette</h1>
                    <p className="bp-lead">
                        An identity and UI for a KN Neuron desktop app that analyses brain waves (EEG) in response
                        to the colours shown on screen. The interface stays grey, so the only colour you see is the one
                        from the experiment.
                    </p>
                    <dl className="bp-meta mono">
                        <div><dt>role_</dt><dd>Identity · UI</dd></div>
                        <div><dt>client_</dt><dd>Brain Palette team, KN Neuron</dd></div>
                        <div><dt>status_</dt><dd>In progress</dd></div>
                        <div><dt>tools_</dt><dd>Figma</dd></div>
                    </dl>
                    <div className="feat-tags">
                        <span className="tag-hard mono">IDENTITY</span>
                        <span className="tag-hard mono">UI</span>
                    </div>
                </div>
            </header>

            {/* ---------- 01 Context ---------- */}
            <section className="bp-section">
                <p className="bp-kicker mono" data-anim="fade">01 · Context</p>
                <h2 className="bp-question" data-anim="fade">How does the experiment work, and who uses the tool?</h2>
                <div className="bp-body" data-anim="fade">
                    <p>
                        Brain Palette is a KN Neuron desktop app for PC that analyses brain waves (EEG) in response to
                        colours shown on screen. <T>[HOW THE EXPERIMENT WORKS, STEP BY STEP]</T>
                    </p>
                    <p>
                        It is used by researchers and by participants. <T>[WHAT EACH OF THEM DOES IN THE APP]</T>
                    </p>
                </div>
            </section>

            {/* ---------- 02 Starting point ---------- */}
            <section className="bp-section">
                <p className="bp-kicker mono" data-anim="fade">02 · The starting point</p>
                <h2 className="bp-question" data-anim="fade">Where did it start?</h2>
                <div className="bp-body" data-anim="fade">
                    <p>The first version of the UI and the logo was AI-generated.</p>
                </div>
                <div data-anim="fade">
                    <AnnotatedShot src={oldMenu.src} alt={oldMenu.alt} ratio="16/10" notes={oldMenu.notes} frame={WindowFrame} />
                </div>
                <div className="bp-old-logo" data-anim="fade">
                    <MediaBlock size="small" border="center" src={null} label="old logo" />
                </div>
            </section>

            {/* ---------- 03 Direction ---------- */}
            <section className="bp-section">
                <p className="bp-kicker mono" data-anim="fade">03 · Direction</p>
                <h2 className="bp-question" data-anim="fade">What should a tool about colour look like?</h2>
                <div className="bp-body" data-anim="fade">
                    <p>
                        The direction took its cue from Teenage Engineering hardware: the physical devices, not their
                        software. Type is set in Space Grotesk and Space Mono.
                    </p>
                </div>
                <ul className="bp-mood" data-anim="stagger" aria-label="Moodboard">
                    {moodboard.map((m) => (
                        <li key={m.label}>
                            {m.src
                                ? <img src={`${import.meta.env.BASE_URL}${m.src}`} alt={m.label} loading="lazy" />
                                : <span className="bp-ph mono">[{m.label}]</span>}
                        </li>
                    ))}
                </ul>

                <blockquote className="bp-pull" data-anim="fade">
                    <p>A fully achromatic UI, with no blue accent, so the only colour on screen is the one from the experiment.</p>
                </blockquote>

                <ul className="bp-swatches" data-anim="stagger" aria-label="Warm grey palette">
                    {greys.map((g) => (
                        <li key={g.name} className="bp-swatch">
                            <span className="bp-swatch-chip" style={{ background: g.hex ?? g.preview }} />
                            <span className="bp-swatch-name mono">{g.name}</span>
                            <span className="bp-swatch-hex mono">{g.hex ?? <T>[HEX]</T>}</span>
                        </li>
                    ))}
                </ul>

                <h3 className="bp-sub" data-anim="fade">Rejected directions</h3>
                <div className="bp-rejected" data-anim="stagger">
                    {rejected.map((r) => <DirectionCard key={r.name} src={r.src} name={r.name} reason={r.reason} />)}
                </div>
            </section>

            {/* ---------- 04 Identity ---------- */}
            <section className="bp-section">
                <p className="bp-kicker mono" data-anim="fade">04 · Identity</p>
                <h2 className="bp-question" data-anim="fade">How did the logo change?</h2>
                <div className="bp-body" data-anim="fade">
                    <p>A painter’s palette motif, with a lighter, more playful logo.</p>
                </div>
                <div className="bp-ba" data-anim="fade">
                    <BeforeAfter before={null} after={null} labels={['Old', 'New']} alt="Logo" />
                </div>
            </section>

            {/* ---------- 05 UI ---------- */}
            <section className="bp-section">
                <p className="bp-kicker mono" data-anim="fade">05 · UI</p>
                <h2 className="bp-question" data-anim="fade">Two ways into the main menu.</h2>
                <div className="bp-switch mono" role="group" aria-label="Menu variant" data-anim="fade">
                    {menuVariants.map((v, i) => (
                        <button
                            key={v.label} type="button" aria-pressed={variant === i}
                            className={variant === i ? 'is-active' : ''} onClick={() => setVariant(i)}
                        >{v.label}</button>
                    ))}
                </div>
                <div className="bp-variants" data-anim="fade">
                    {menuVariants.map((v, i) => (
                        <figure key={v.label} className={`bp-variant${variant === i ? ' is-active' : ''}`}>
                            <WindowFrame label="Brain Palette">
                                {v.src
                                    ? <img className="bp-variant-img" src={`${import.meta.env.BASE_URL}${v.src}`} alt={v.alt} loading="lazy" />
                                    : <span className="bp-ph mono">[{v.alt}]</span>}
                            </WindowFrame>
                            <figcaption className="mono">{v.label}: {v.name}</figcaption>
                        </figure>
                    ))}
                </div>

                <div className="bp-body" data-anim="fade">
                    <p>
                        An idea in progress: the user’s colour as a slowly moving wave in the background.
                        Click to try another colour.
                    </p>
                </div>
            </section>

            {/* ---------- 06 Designing for an experiment ---------- */}
            <section className="bp-section">
                <p className="bp-kicker mono" data-anim="fade">06 · Designing for an experiment</p>
                <h2 className="bp-question" data-anim="fade">What does the research ask of the interface?</h2>
                <ul className="bp-constraints" data-anim="stagger">
                    {constraints.map((c, i) => (
                        <li key={i}>
                            <span className="bp-c-key mono">constraint_</span><span>{c.need}</span>
                            <span className="bp-c-key mono">ui_</span><span>{c.answer}</span>
                        </li>
                    ))}
                </ul>
            </section>

            {/* ---------- 07 Status & next steps ---------- */}
            <section className="bp-section">
                <p className="bp-kicker mono" data-anim="fade">07 · Status &amp; next steps</p>
                <h2 className="bp-question" data-anim="fade">Where is it now?</h2>
                <ul className="bp-list" data-anim="stagger">
                    <li><span className="bp-mark mono">[✓]</span><span>Main menu designed in two variants: basic and with a painter’s palette.</span></li>
                    <li><span className="bp-mark mono">[✓]</span><span><T>[WHAT ELSE IS DONE]</T></span></li>
                    <li><span className="bp-mark mono">[ ]</span><span>Explore the user’s colour as a slowly moving wave in the background.</span></li>
                    <li><span className="bp-mark mono">[ ]</span><span><T>[NEXT STEP]</T></span></li>
                </ul>
            </section>
        </article>
    )
}
