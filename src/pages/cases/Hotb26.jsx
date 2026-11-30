import { Link } from 'react-router-dom'
import MediaBlock from '../../components/MediaBlock.jsx'
import Stage from '../../components/Stage.jsx'
import ExplodedPoster from '../../components/ExplodedPoster.jsx'
import PhotoRow from '../../components/PhotoRow.jsx'
import useHotbAnimations from './useHotbAnimations.js'
import { stage, stageBg } from './hotb26Stage.js'
import { poster, posterLayers } from './hotb26Layers.js'
import './hotb26.css'

// Podstrona case study: Heroes of the Brain 2026.
// Cały układ i treść są tutaj — inne projekty mają własne pliki w src/pages/cases/.
//
// Obrazki: wrzuć do public/images/hotb/ i wpisz ścieżkę w src, np. src="images/hotb/rollup.webp"
// <mark className="todo-mark"> = do sprawdzenia; gdy potwierdzisz, usuń znacznik i zostaw sam tekst.

const challenges = [
    { key: 'A', title: 'Team_consistency', text: 'Five designers, dozens of formats, one brand. Before anyone could start, the team needed a shared base: a defined identity, ready-to-use assets and example graphics to follow, so everything made before and during the event would look like it came from one hand.' },
    { key: 'B', title: 'Digital_to_print', text: 'The palette had to work on glowing screens, matte paper, CMYK print and DTF transfers on black cotton, so I built a matching print set of colours.' },
    { key: 'C', title: 'Built_to_last', text: 'Every year the look had been reinvented, so the event never built a face people could recognise. The goal: an identity memorable enough to tie to HOTB, and documented well enough to outlive the edition.' },
    { key: 'D', title: 'Approval_deadlines', text: 'Five patrons had to approve every piece carrying their logo, in two to five rounds each. Late sponsor logos, changing category details and fixed print dates kept squeezing the time left for design.' },
]


// „04 Gallery” — scena z mockupami: dane i opis pól w ./hotb26Stage.js
// „07 On site” — zdjęcia z eventu, na których widać grafiki. Jeden rząd, klik = powiększenie.
// src względem public/ (np. 'images/hotb/event-rollup.webp'); null = placeholder. Najlepiej 4–6 zdjęć.
const onSite = [
    { src: null, alt: 'Roll-up at the venue', caption: 'The roll-up on day one.' },
    { src: null, alt: 'Crew in event T-shirts', caption: 'Crew T-shirts in action.' },
    { src: null, alt: 'Stickers on laptops', caption: 'Stickers that made it onto laptops.' },
    { src: null, alt: 'ID badges', caption: 'Colour-coded badges — role readable from across the room.' },
    { src: null, alt: 'Opening presentation', caption: 'Opening deck on the main screen.' },
]

export default function Hotb26() {
    const ref = useHotbAnimations()

    return (
        <article className="hotb" ref={ref}>
            {/* ---------- Hero ---------- */}
            <header className="hotb-hero" data-anim="hero">
                <Link to="/#projects" className="page-back mono" aria-label="Back to all projects">&lt;</Link>
                <h1 className="hotb-title pixel" data-anim="scramble">Heroes of the Brain</h1>
                <p className="hotb-lead">
                    Third edition, first complete system. I art-directed a five-person team through everything
                    a 24-hour brain–computer interface hackathon needs: from social templates to stickers,
                    ID badges, roll-up and presentations.
                </p>
                <dl className="hotb-meta mono">
                    <div><dt>role_</dt><dd>Art Direction · Identity</dd></div>
                    <div><dt>team_</dt><dd>5 designers</dd></div>
                    <div><dt>timeline_</dt><dd>Mar 2026 – Nov 2026</dd></div>
                    <div><dt>tools_</dt><dd>Figma, Affinity</dd></div>
                </dl>
                <div className="feat-tags">
                    <span className="tag-hard mono">ART DIRECTION</span>
                    <span className="tag-hard mono">BRAND IDENTITY</span>
                    <span className="tag-hard mono">PRINT</span>
                </div>
            </header>

            <div className="hotb-kv" data-anim="fade">
                <MediaBlock size="wide" border="center" src={null} label="key visual" />
            </div>

            {/* ---------- 01 Context ---------- */}
            <section className="hotb-section">
                <p className="hotb-kicker mono" data-anim="fade">01 · Context</p>
                <h2 className="hotb-question" data-anim="fade">What do you do when every edition starts almost from scratch?</h2>
                <div className="hotb-body" data-anim="fade">
                    <p>
                        Heroes of the Brain is a 24-hour neurohackathon run by the KN Neuron research group and the
                        faculty student council (WRSS W4N) at Wrocław University of Science and Technology, where teams
                        build brain–computer interface projects, mostly with EEG.
                    </p>
                    <p>
                        2026 was the third edition. The logo and core colours carried over each year, but layouts, graphics
                        and typography were reinvented every time. Not because earlier directions were weak: the identity
                        was simply never written down or handed over. Last year’s prints also came out too dark to read.
                        Having worked on the 2025 edition, I knew where things broke, partly because I’d broken some of them myself 🤓
                    </p>
                    <p>
                        Instead of extending the 2025 look, which never quite matched the event, I took the strongest
                        parts of both previous editions, pushed the cyberpunk aesthetic further and documented everything,
                        so the next team can build on it instead of starting over.
                    </p>
                </div>
            </section>

            {/* ---------- 02 Challenge ---------- */}
            <section className="hotb-section">
                <p className="hotb-kicker mono" data-anim="fade">02 · Challenge</p>
                <h2 className="hotb-question" data-anim="fade">How do you keep five designers on one brand - and still hit every deadline?</h2>
                <div className="hotb-cards" data-anim="cascade">
                    {challenges.map((c) => (
                        <div key={c.key} className="hotb-card">
                            <h3 className="hotb-card-title mono"><span className="hotb-key">{c.key}</span> {c.title}</h3>
                            <p>{c.text}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* ---------- 03 Visual system ---------- */}
            <section className="hotb-section">
                <p className="hotb-kicker mono" data-anim="fade">03 · Visual system</p>
                {/* nagłówek przykleja się razem z plakatem; wstęp widać na starcie, potem się zwija,
                    żeby plakat był większy (ExplodedPoster: head / intro) */}
                <ExplodedPoster
                    poster={poster} layers={posterLayers}
                    head={<h2 className="hotb-question" data-anim="fade">What’s left when you strip the brand down to its building blocks?</h2>}
                    intro={
                        <div className="hotb-body" data-anim="fade">
                            {/* skrócone: szczegóły o line arcie, limonce, ikonach i JetBrains Mono są teraz
                                w opisach warstw plakatu (hotb26Layers.js) */}
                            <p>
                                The logo, core palette and display fonts stayed. Around them I built a toolkit of new elements,
                                and every piece the team made was assembled from the same layers. Here’s the A3 poster, taken apart.
                            </p>
                        </div>
                    }
                />
                <div className="hotb-body" data-anim="fade">
                    <p>
                        For print, every colour got a CMYK version adjusted for ink on paper: the intense purple toned down,
                        since CMYK can’t reproduce it, and the lime softened so it doesn’t turn flat. I also added dithering
                        to the toolkit as an optional texture and encouraged the team to explore it in their briefs.
                    </p>
                </div>
            </section>

            {/* ---------- 04 Gallery ---------- */}
            <section className="hotb-section hotb-section--stage">
                <p className="hotb-kicker mono" data-anim="fade">04 · Gallery</p>
                <h2 className="hotb-question" data-anim="fade">From file to the real world.</h2>
                <Stage items={stage} bg={stageBg} data-anim="stage" />
            </section>

            {/* ---------- 05 Process ---------- */}
            <section className="hotb-section">
                <p className="hotb-kicker mono" data-anim="fade">05 · Process</p>
                <ol className="hotb-log mono" data-anim="type">
                    <li><span className="hotb-log-key">&gt; direction:</span> One shared Figma project with the look, palette and templates.</li>
                    <li><span className="hotb-log-key">&gt; briefs:</span> A ClickUp brief for every piece, and specific feedback on every draft.</li>
                    <li><span className="hotb-log-key">&gt; approvals:</span> Sign-off rounds with ministries, the university and the city; patron logos adapted for dark backgrounds.</li>
                    <li><span className="hotb-log-key">&gt; production:</span> Every file checked before print: format, scale, vectors, CMYK, bleed and cut lines, matched to each printer.</li>
                </ol>
            </section>

            {/* ---------- 06 Outcome ---------- */}
            <section className="hotb-section">
                <p className="hotb-kicker mono" data-anim="fade">06 · Outcome</p>
                <h2 className="hotb-question" data-anim="fade">Did it work?</h2>
                <ul className="hotb-list" data-anim="stagger">
                    <li><span className="hotb-check mono">[✓]</span><span><b className="hotb-key mono">A</b> One system behind every piece, before and during the event: 70 pieces across 9 types of material.</span></li>
                    <li><span className="hotb-check mono">[✓]</span><span><b className="hotb-key mono">B</b> Readable prints, with only one sticker, the one on lime, drifting slightly in colour.</span></li>
                    <li><span className="hotb-check mono">[✓]</span><span><b className="hotb-key mono">C</b> A documented brand book, ready for the next edition’s team: the first step towards a look people recognise year after year.</span></li>
                    <li><span className="hotb-check mono">[✓]</span><span><b className="hotb-key mono">D</b> All five patrons signed off and everything went to print on time, despite late logos and shifting details.</span></li>
                </ul>
            </section>

            {/* ---------- 07 On site ---------- */}
            <section className="hotb-section">
                <p className="hotb-kicker mono" data-anim="fade">07 · On site</p>
                <h2 className="hotb-question" data-anim="fade">How did it look in the room?</h2>
                <PhotoRow photos={onSite} data-anim="stagger" />
            </section>

            {/* ---------- 08 Next time ---------- */}
            <section className="hotb-section">
                <p className="hotb-kicker mono" data-anim="fade">08 · What I'd improve</p>
                <ul className="hotb-list" data-anim="stagger">
                    <li><span className="hotb-box mono">[!]</span><span><b>Set the team rules on day one.</b>{' '}One shared
                        Figma file, file naming and where tasks live, written down before the first brief, not agreed
                        along the way.
                    </span></li>
                    <li><span className="hotb-box mono">[!]</span><span><b>Plan every graphic up front.</b>{' '}A full list of
                        deliverables, reviewed by the other coordinators, so the scope is clear from the start.
                    </span></li>
                    <li><span className="hotb-box mono">[!]</span><span><b>Ask for logos early.</b>{' '}A ready-made line for
                        the partnerships team’s emails, asking every sponsor, patron and partner for a white or dark-background
                        logo from the first contact.
                    </span></li>
                    <li><span className="hotb-box mono">[!]</span><span><b>Make social media worth engaging with.</b>{' '}
                        The templates kept posts consistent; next time the content should invite interaction and reach
                        beyond the usual audience.
                    </span></li>
                    <li><span className="hotb-box mono">[!]</span><span><b>Design for the venue, not just the event.</b>{' '}
                        Infographics, team and table signage and a room map, so participants and the jury always know where to go.
                    </span></li>
                    <li><span className="hotb-box mono">[!]</span><span><b>Go fully English from day one.</b>{' '}
                        One language across every material, instead of switching on only a few.
                    </span></li>
                </ul>
            </section>
        </article>
    )
}