import MediaBlock from '../components/MediaBlock.jsx'
import { LINKS } from '../data/links.js'
import './Subpage.css'

// Co robię + narzędzia. Kolejność = to, co ma zostać zapamiętane najpierw.
const skills = [
  { area: 'UI/UX and product design', tools: 'Figma' },
  { area: 'Brand identity and art direction', tools: 'Figma, Affinity' },
  { area: 'Frontend', tools: 'React, GSAP' },
]

export default function About() {
  return (
    <main className="page side-pad">
      <h1 className="page-title pixel">about_me</h1>

      <div className="about-grid">
        <div className="about-text">
          <p className="page-lead">
            I'm Kamil, a product designer who codes. I design interfaces and brand identities and build
            them in React, so what ships looks like what was designed.
          </p>
          <p className="page-lead">
            Most of my work so far is in neurotech. I design for KN Neuron, a student neurotech research
            group at Wrocław University of Science and Technology, where I study Computer Engineering:
            from a 70-piece identity system for a 24-hour brain–computer interface hackathon to UIs for
            EEG research tools.
          </p>
        </div>
        {/* zdjęcie: wrzuć do public/images/ i wpisz ścieżkę w src, np. 'images/kamil.webp' */}
        <div className="about-photo">
          <MediaBlock border="center" src={null} label="photo" />
        </div>
      </div>

      <section className="case-section">
        <h2 className="case-section-title pixel">What I do</h2>
        <dl className="about-skills">
          {skills.map((s) => (
            <div key={s.area}>
              <dt>{s.area}</dt>
              <dd className="mono">{s.tools}</dd>
            </div>
          ))}
        </dl>
        <p>
          This site is designed and built by me.{' '}
          <a className="about-link" href={LINKS.repo} target="_blank" rel="noreferrer">
            See the code on GitHub<span aria-hidden="true"> ↗</span>
          </a>
        </p>
      </section>

      <section className="case-section">
        <h2 className="case-section-title pixel">Availability</h2>
        <p>
          Open to internships and freelance from February 2027, in Wrocław or remote.
          Polish (native), English (B2).
        </p>
        {LINKS.email && (
          <p>
            Write to me at <a className="about-link" href={`mailto:${LINKS.email}`}>{LINKS.email}</a>
          </p>
        )}
      </section>

      <div className="contact-ctas">
        {LINKS.cv && <a href={LINKS.cv} className="btn-hard mono page-btn" target="_blank" rel="noreferrer">Download CV</a>}
        <a href={LINKS.linkedin} className="btn-hard mono page-btn" target="_blank" rel="noreferrer">LinkedIn</a>
        <a href={LINKS.github} className="btn-hard mono page-btn" target="_blank" rel="noreferrer">GitHub</a>
      </div>
    </main>
  )
}
