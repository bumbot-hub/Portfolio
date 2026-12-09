import { Link, NavLink, useLocation } from 'react-router-dom'
import { LINKS } from '../data/links.js'
import './NavBar.css'

// Minimalne menu u góry: same napisy. Na /contact (ciemne tło) przełącza się na jasny wariant.
export default function NavBar() {
    const { pathname, hash } = useLocation()
    const dark = pathname === '/contact'
    const solid = pathname !== '/' && !dark   // podstrony się przewijają — menu dostaje tło pod tekstem
    const onProjects = pathname === '/' && hash === '#projects'

    return (
        <nav className={`nav-bar side-pad${pathname === '/' ? ' nav-bar--home' : ''}${dark ? ' nav-bar--dark' : ''}${solid ? ' nav-bar--solid' : ''}`} aria-label="Main">
            <Link to="/" className="nav-name">Kamil Kula</Link>
            <ul className="nav-links">
                <li><Link to="/#projects" className={`nav-link${onProjects ? ' is-current' : ''}`}>Projects</Link></li>
                <li><NavLink to="/about" className={({ isActive }) => `nav-link${isActive ? ' is-current' : ''}`}>About</NavLink></li>
                <li><NavLink to="/contact" className={({ isActive }) => `nav-link${isActive ? ' is-current' : ''}`}>Contact</NavLink></li>
                {LINKS.cv && <li><a href={LINKS.cv} className="nav-link" target="_blank" rel="noreferrer" aria-label="CV (PDF, opens in new tab)">CV ↗</a></li>}
            </ul>
        </nav>
    )
}
