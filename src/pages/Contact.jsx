import { LINKS } from '../data/links.js'
import './Contact.css'

export default function Contact() {
    return (
        <main className="contact side-pad">
            <div className="contact-inner">
                <div className="contact-label mono">contact</div>
                <h1 className="contact-title h-display">Let's work together</h1>
                <p className="contact-text">Open to internships, freelance and collaborations.</p>
                <div className="contact-ctas">
                    {LINKS.email && <a href={`mailto:${LINKS.email}`} className="btn-hard-light">{LINKS.email}</a>}
                    <a href={LINKS.linkedin} className="btn-hard-light" target="_blank" rel="noreferrer">LinkedIn</a>
                    <a href={LINKS.github} className="btn-hard-light" target="_blank" rel="noreferrer">GitHub</a>
                    <a href={LINKS.cv} className="btn-hard-light" target="_blank" rel="noreferrer">CV</a>
                </div>
            </div>
            <p className="contact-copy">© {new Date().getFullYear()} Kamil Kula</p>
        </main>
    )
}
