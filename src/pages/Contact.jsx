import { LINKS } from '../data/links.js'
import './Contact.css'

export default function Contact() {
    return (
        <main className="contact side-pad">
            <div className="contact-inner">
                <div className="contact-label mono">contact</div>
                <h1 className="contact-title h-display">Let's work together</h1>
                <p className="contact-text">Open to internships, freelance and collaborations.</p>
                {/* adres widoczny tekstem — rekruterzy go kopiują, a mailto nie każdemu otwiera pocztę */}
                {LINKS.email && <a href={`mailto:${LINKS.email}`} className="contact-email">{LINKS.email}</a>}
                <div className="contact-ctas">
                    <a href={LINKS.linkedin} className="btn-hard-light" target="_blank" rel="noreferrer">LinkedIn</a>
                    <a href={LINKS.github} className="btn-hard-light" target="_blank" rel="noreferrer">GitHub</a>
                    {LINKS.cv && <a href={LINKS.cv} className="btn-hard-light" target="_blank" rel="noreferrer">CV</a>}
                </div>
            </div>
            <p className="contact-copy">© {new Date().getFullYear()} Kamil Kula</p>
        </main>
    )
}
