import { useLayoutEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { scramble } from '../lib/scramble.js'
import './Hero.css'

// Pozycjonowanie: jedno zdanie (kim jestem) + umiejętności jako tagi (nie tytuły stanowisk).
const skills = ['UI/UX', 'Brand identity', 'Frontend']

export default function Hero() {
    const titleRef = useRef(null)

    // tytuł „dekoduje się” z losowych znaków, jak tytuły podstron
    useLayoutEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
        const lines = titleRef.current?.querySelectorAll('span') ?? []
        const tweens = Array.from(lines, (el, i) => scramble(el, { duration: 1.2, delay: 0.15 + i * 0.25 }))
        return () => tweens.forEach((t) => t?.kill())   // kill → onInterrupt przywraca gotowy napis
    }, [])

    return (
        <header className="hero blueprint side-pad">
            <div className="hero-inner">
                <h1 className="hero-title" ref={titleRef} aria-label="Kamil Kula">
                    <span aria-hidden="true">KAMIL</span>
                    <span aria-hidden="true">KULA</span>
                </h1>
                <div className="hero-bottom">
                    <div className="hero-info">
                        <p className="hero-tagline">
                            <b>Product designer who codes.</b> I design interfaces and brand identities,
                            then build them in React.
                        </p>
                        <ul className="hero-roles" aria-label="Skills">
                            {skills.map((s) => <li key={s} className="tag-hard mono">{s}</li>)}
                        </ul>
                        <p className="hero-where mono">Wrocław · open to internships &amp; freelance</p>
                    </div>
                </div>
            </div>
        </header>
    )
}
