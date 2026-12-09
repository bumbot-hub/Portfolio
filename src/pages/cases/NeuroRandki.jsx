import { useState } from 'react'
import { Link } from 'react-router-dom'
import MediaBlock from '../../components/MediaBlock.jsx'
import BeforeAfter from '../../components/BeforeAfter.jsx'
import AnnotatedShot from '../../components/AnnotatedShot.jsx'
import { BrowserFrame } from '../../components/ScreenFrame.jsx'
import useCaseAnimations from '../../lib/useCaseAnimations.js'
import '@fontsource/oxanium/400.css'
import '@fontsource/oxanium/600.css'
import '@fontsource/oxanium/800.css'
import '@fontsource/share-tech-mono/400.css'
import './neuroRandki.css'

// Podstrona case study: Neuro Randki (redesign UI + logo).
// Obrazki: public/images/neuro-randki/ → wpisz ścieżkę w src/before/after/figma/shipped, np. imgSrc + '/old_homepage.png'.
// null = placeholder w docelowych proporcjach z nazwą elementu.
// <mark className="todo-mark">[…]</mark> = do uzupełnienia; gdy wpiszesz treść, usuń znacznik.

const T = ({ children }) => <mark className="todo-mark">{children}</mark>

// Link do publicznego repo zespołu. null = placeholder.
const repoUrl = "https://github.com/KN-Neuron/neuro-randki"

const imgSrc = './images/neuro-randki'
// Zrzuty aplikacji są w 16:9 (PC, pełny ekran przeglądarki)
const RATIO = '16/9'
const SITE = 'neuro-randki.app'
// ramka przeglądarki dla AnnotatedShot — stały komponent (nie tworzony w render), żeby obraz nie przeładowywał się przy hoverze
const NrFrame = (p) => <BrowserFrame label={SITE} ratio={RATIO} {...p} />

// „02 The starting point” — stary ekran ze znacznikami. x / y = pozycja znacznika w % ekranu.
const oldScreen = {
    src: imgSrc + '/old_homepage.png', alt: 'Old player registration screen',
    notes: [
        { x: 57, y: 14, text: 'No logo: the name was a line of small, spaced-out caps you’d never remember.' },
        { x: 65, y: 32, text: 'The only “game” in it: emoji hearts and a pink gradient.' },
        { x: 37, y: 54, text: 'Bare underline inputs with light pink placeholders, hard to spot from a few steps away.' },
    ],
}

// „03 Identity” — inspiracje: retro gry-kalkulatory miłości, Y2K, cute tech. Wpisz src i podpis.
const inspo = [
    { src: imgSrc + '/inspo_love_meter.png', label: 'Retro arcade love meter' },
    { src: imgSrc + '/inspo_cute_ui.png', label: 'Cute retro UI windows' },
    { src: imgSrc + '/inspo_y2k_logos.png', label: 'Y2K logo styles' },
]

// Kolory z nowego UI. preview = przybliżenie ze screena; wpisz dokładny hex z Figmy.
const colors = [
    { name: 'Hot pink', preview: '#FF4FC8', hex: '#FF4FC8'  },
    { name: 'Plum', preview: '#2A0E24', hex: '#2A0E24' },
    { name: 'Orange', preview: '#FF9B1A', hex: '#FF9B1A' },
    { name: 'Blush', preview: '#FFC2CC', hex: '#FFC2CC' },
    { name: 'White', preview: '#FFFFFF', hex: '#FFFFFF' },
]

// Kroje. font = styl, którym nazwa kroju jest wyświetlona w tabelce (Oxanium i Share Tech Mono ładowane wyżej; Planet Kosmos nie ma w @fontsource → font strony). sample = jak wygląda (podgląd tekstem) — jeśli fontu nie ma na stronie, wstaw img z próbką.
const type = [
    { role: 'heading 1_', name: 'Planet Kosmos', size: '80px', weight: '400 Regular', font: { fontFamily: "'Planet Kosmos', sans-serif", fontWeight: 400 } },
    { role: 'heading 2_', name: 'Oxanium', size: '48px', weight: '600 SemiBold', font: { fontFamily: 'Oxanium', fontWeight: 600 } },
    { role: 'heading 3_', name: 'Oxanium', size: '32px', weight: '400 Regular', font: { fontFamily: 'Oxanium', fontWeight: 400 } },
    { role: 'cta buttons_', name: 'Oxanium', size: '24px', weight: '800 ExtraBold', font: { fontFamily: 'Oxanium', fontWeight: 800 } },
    { role: 'labels, inputs, buttons_', name: 'Oxanium', size: '19px', weight: '600 SemiBold', font: { fontFamily: 'Oxanium', fontWeight: 600 } },
    { role: 'body_', name: 'Share Tech Mono', size: '19px', weight: '400 Regular', font: { fontFamily: "'Share Tech Mono', monospace", fontWeight: 400 } },
]

// Assety: serce-przycisk, kot, ikony, tło z rastrem itd.
const assets = [
    { src: imgSrc + '/heart_button.png', label: 'Heart button' },
    { src: imgSrc + '/cat.png', label: 'Peeking cat' },
    { src: imgSrc + '/heart_icons.png', label: 'Heart icons' },
    { src: imgSrc + '/bg.png', label: 'Dithered background' },
]

// „04 Redesign” — kluczowe ekrany: stary vs nowy + decyzje projektowe.
const screens = [
    { name: 'Homepage', alt: 'Screen 1', before: imgSrc + '/old_homepage.png', after: imgSrc + '/new_homepage.png', decisions: ['A real logo replaces the small “NEURO-RANDKI” label, so the game has a name you remember.', 'The start button became a big heart sticker: the one thing a passer-by can’t miss.', 'Each player gets a framed card, so the form reads as two sides of a match.'] },
    { name: 'Counter', alt: 'Screen 2', before: imgSrc + '/old_counting.png', after: imgSrc + '/new_counting.png', decisions: ['The countdown digit is set in the logo’s italic display style, so even a loading screen stays on brand.', 'Instructions moved to mono and dropped the orange, so they read as a calm system message.'] },
    { name: 'Scores', alt: 'Screen 3', before: imgSrc + '/old_score.png', after: imgSrc + '/new_score.png', decisions: ['The score is the hero of the screen: a big display number framed by hearts.', 'Replay moved to orange, so the next action stands apart from the pink content.'] },
]

// 04: jeden ekran naraz — przełączasz zakładkami nad zrzutem (na klawiaturze też ← →, gdy fokus jest na zakładkach)
function ScreenGallery() {
    const [cur, setCur] = useState(0)
    const go = (d) => setCur((c) => (c + d + screens.length) % screens.length)
    const s = screens[cur]

    return (
        <div className="nr-gallery" data-anim="fade">
            <div className="nr-gallery-bar">
                <div className="nr-tabs" role="tablist" aria-label="Redesigned screens"
                    onKeyDown={(e) => {
                        if (e.key === 'ArrowRight') { e.preventDefault(); go(1) }
                        if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1) }
                    }}>
                    {screens.map((t, i) => (
                        <button
                            key={t.name} type="button" role="tab"
                            id={`nr-tab-${i}`} aria-selected={i === cur} aria-controls="nr-gallery-panel"
                            tabIndex={i === cur ? 0 : -1}
                            className={`nr-tab mono${i === cur ? ' is-active' : ''}`}
                            onClick={() => setCur(i)}
                        >{String(i + 1).padStart(2, '0')}_ {t.name}</button>
                    ))}
                </div>
            </div>
            <div className="nr-screen-row" id="nr-gallery-panel" role="tabpanel" aria-labelledby={`nr-tab-${cur}`}>
                <BrowserFrame label={SITE} ratio={RATIO}>
                    {/* bez key: komponent zostaje ten sam, więc suwak zachowuje pozycję po zmianie ekranu */}
                    <BeforeAfter before={s.before} after={s.after} labels={['Old', 'New']} alt={s.alt} initial={92} />
                </BrowserFrame>
                <ul className="nr-list nr-screen-text" key={cur}>
                    {s.decisions.map((d, k) => (
                        <li key={k}><span className="nr-arrow mono">→</span><span>{d}</span></li>
                    ))}
                </ul>
            </div>
        </div>
    )
}

export default function NeuroRandki() {
    const ref = useCaseAnimations()

    return (
        <article className="nr" ref={ref}>
            {/* ---------- Hero ---------- */}
            <header className="nr-hero" data-anim="hero">
                <h1 className="nr-title pixel" data-anim="scramble">neuro randki</h1>
                <p className="nr-lead">
                    A UI redesign and a new logo for a web app, designed for PC and used mostly at KN Neuron events.
                    The development team built an AI-generated first version and asked me to redesign it.
                </p>
                <dl className="nr-meta mono">
                    <div><dt>role_</dt><dd>UI Redesign · Logo</dd></div>
                    <div><dt>client_</dt><dd>KN Neuron, neuro randki team</dd></div>
                    <div><dt>timeline_</dt><dd>May 2026 – Jun 2026</dd></div>
                    <div><dt>tools_</dt><dd>Figma</dd></div>
                </dl>
                <div className="feat-tags">
                    <span className="tag-hard mono">UI REDESIGN</span>
                    <span className="tag-hard mono">LOGO</span>
                </div>
            </header>

            <div className="nr-kv" data-anim="fade">
                <MediaBlock size="wide" border="center" src={null} label="key visual" />
            </div>

            {/* ---------- 01 Context ---------- */}
            <section className="nr-section">
                <p className="nr-kicker mono" data-anim="fade">01 · Context</p>
                <h2 className="nr-question" data-anim="fade">What is Neuro Randki, and who uses it?</h2>
                <div className="nr-body" data-anim="fade">
                    <p>
                        Neuro Randki is a playful matchmaking game for PC, built by KN Neuron. Two people put on EEG
                        headsets, and an algorithm developed by the group’s AI team compares their brain activity to
                        score how well their “brain-prints” match.
                    </p>
                    <p>
                        It isn’t an everyday app: it runs at KN Neuron’s stand during university events and fairs.
                        Pairs of visitors, mostly people trying EEG for the first time, play on their own: they type in
                        their nicknames, read the instructions and click through a few-minute session while others
                        gather around.
                    </p>
                    <p>
                        That set the brief. The app had to explain itself in seconds, read clearly from a few steps away,
                        and feel like a game rather than a lab tool, closer to retro love-calculator games than to
                        scientific software.
                    </p>
                </div>
            </section>

            {/* ---------- 02 Starting point ---------- */}
            <section className="nr-section">
                <p className="nr-kicker mono" data-anim="fade">02 · The starting point</p>
                <h2 className="nr-question" data-anim="fade">What did the first version look like?</h2>
                <div className="nr-body" data-anim="fade">
                    <p>
                        Clean, minimal and generic: it looked like every other AI-generated page. The only things linking
                        it to the old matchmaking games it was meant to echo were the premise and the pink. Nothing about
                        it said “game”, and nothing would make a passer-by stop at the stand.
                    </p>
                </div>
                <div data-anim="fade">
                    <AnnotatedShot {...oldScreen} ratio={RATIO} frame={NrFrame} layout="popover" />
                </div>
            </section>

            {/* ---------- 03 Identity ---------- */}
            <section className="nr-section">
                <p className="nr-kicker mono" data-anim="fade">03 · Identity</p>
                <h2 className="nr-question" data-anim="fade">What should the app be recognised by?</h2>
                <div className="nr-body" data-anim="fade">
                    <p>
                        The brief already pointed to retro love-calculator games, so I started there and pushed it
                        further: cuter, and more tech, since the game runs on real tech, with EEG headsets reading
                        players’ brain activity. On top of that came a dose of Y2K. The same mix shaped the logo,
                        the palette, the type and a small set of assets the team could reuse across screens.
                    </p>
                </div>

                <h3 className="nr-sub mono" data-anim="fade">inspiration_</h3>
                <div className="nr-grid nr-grid--3 nr-inspo" data-anim="stagger">
                    {inspo.map((m) => <MediaBlock key={m.label} size="small" border="center" src={m.src} label={m.label} />)}
                </div>

                <h3 className="nr-sub mono" data-anim="fade">logo_</h3>
                <div className="nr-logo" data-anim="fade">
                    <MediaBlock size="wide" border="center" src={`${imgSrc}/logo.png`} label="new logo" />
                </div>

                <h3 className="nr-sub mono" data-anim="fade">colour_</h3>
                <ul className="nr-swatches" data-anim="stagger" aria-label="Colour palette">
                    {colors.map((c) => (
                        <li key={c.name} className="nr-swatch">
                            <span className="nr-swatch-chip" style={{ background: c.hex ?? c.preview }} />
                            <span className="nr-swatch-name mono">{c.name}</span>
                        </li>
                    ))}
                </ul>

                <h3 className="nr-sub mono" data-anim="fade">type_</h3>
                <dl className="nr-type" data-anim="stagger">
                    {type.map((t) => (
                        <div key={t.role} className="nr-type-row">
                            <dt className="mono">{t.role}</dt>
                            <dd className="nr-type-name" style={t.font}>{t.name}</dd>
                            <dd className="nr-type-spec mono">{t.size} · {t.weight}</dd>
                        </div>
                    ))}
                </dl>

                <h3 className="nr-sub mono" data-anim="fade">assets_</h3>
                <div className="nr-grid nr-grid--4 nr-assets" data-anim="stagger">
                    {assets.map((a) => <MediaBlock key={a.label} size="small" border="center" src={a.src} label={a.label} />)}
                </div>
            </section>

            {/* ---------- 04 Redesign ---------- */}
            <section className="nr-section">
                <p className="nr-kicker mono" data-anim="fade">04 · Redesign</p>
                <h2 className="nr-question" data-anim="fade">What changed, screen by screen?</h2>
                <ScreenGallery />
            </section>

            {/* ---------- 05 Handoff ---------- */}
            <section className="nr-section">
                <p className="nr-kicker mono" data-anim="fade">05 · Handoff</p>
                <h2 className="nr-question" data-anim="fade">What happened between Figma and the shipped app?</h2>
                <div className="nr-body" data-anim="fade">
                    <p>
                        The developers implemented the redesign themselves, so the shipped version isn’t a 1:1 copy of
                        the Figma file. Their code is public:{' '}
                        <a className="nr-link" href={repoUrl} target="_blank" rel="noreferrer">
                            see the repository<span aria-hidden="true"> ↗</span>
                        </a>
                    </p>
                    <p>
                        After the handoff the app kept growing: the team added EEG device pairing, a solo mode and
                        a friendship graph on their own, and the new screens still follow the same look.
                    </p>
                </div>
            </section>

            {/* ---------- 06 Outcome ---------- */}
            <section className="nr-section">
                <p className="nr-kicker mono" data-anim="fade">06 · Outcome</p>
                <h2 className="nr-question" data-anim="fade">Did it work?</h2>
                <ul className="nr-list" data-anim="stagger">
                    <li><span className="nr-check mono">[✓]</span><span>The redesign was implemented by the development team and is used at events.</span></li>
                    <li><span className="nr-check mono">[✓]</span><span>The team rated the result very highly.</span></li>
                    <li><span className="nr-check mono">[✓]</span><span>The style held up as the app grew: new features built after the handoff reuse the same look.</span></li>
                </ul>
            </section>

            {/* ---------- 07 What I'd improve ---------- */}
            <section className="nr-section">
                <p className="nr-kicker mono" data-anim="fade">07 · What I'd improve</p>
                <ul className="nr-list" data-anim="stagger">
                    <li>
                        <span className="nr-arrow mono">→</span>
                        <span>
                            <b>Stay in the loop during implementation.</b> I handed over the Figma file and stepped back;
                            short check-ins with the developers while they built it would have kept the shipped app
                            much closer to the design.
                        </span>
                    </li>
                </ul>
            </section>
        </article>
    )
}
