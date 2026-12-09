// Render po stronie serwera — używany TYLKO przy buildzie przez scripts/prerender.js
// (każda trasa zapisywana jako statyczny HTML z pełną treścią). W przeglądarce startuje src/main.jsx.
//
// prerenderToNodeStream (React 19) czeka, aż wszystkie leniwe komponenty (np. podstrony case study
// ładowane przez lazy + Suspense) się załadują, więc w HTML ląduje cała treść, a nie „loading…”.
import { prerenderToNodeStream } from 'react-dom/static'
import { StaticRouter } from 'react-router-dom'
import App from './App.jsx'
import { projects } from './data/projects.js'

const BASE = import.meta.env.BASE_URL                       // np. '/' albo '/Portfolio/'
const SITE = `${__SITE_ORIGIN__}${BASE}`                    // pełny adres strony, np. https://…/Portfolio/

const DEFAULT_TITLE = 'Kamil Kula — Product designer who codes'
const DEFAULT_DESC = 'Kamil Kula, product designer who codes, based in Wrocław. UI/UX, brand identity and frontend (React). Selected projects and logofolio.'

// Trasy do wygenerowania + tytuł i opis każdej (title zgodny z document.title w Project.jsx).
export const routes = [
    { path: '/', title: DEFAULT_TITLE, description: DEFAULT_DESC },
    { path: '/about', title: 'About — Kamil Kula', description: DEFAULT_DESC },
    { path: '/contact', title: 'Contact — Kamil Kula', description: DEFAULT_DESC },
    ...[...new Set(projects.map((p) => p.slug))].map((slug) => {
        const p = projects.find((x) => x.slug === slug)
        return { path: `/projects/${slug}`, title: `${p.heading} — Kamil Kula`, description: p.description }
    }),
]

export const site = SITE

export async function render(path) {
    const location = BASE.replace(/\/$/, '') + path      // pełna ścieżka z base, np. /Portfolio/projects/hotb-26
    const { prelude } = await prerenderToNodeStream(
        <StaticRouter basename={BASE} location={location}>
            <App />
        </StaticRouter>,
        // Bez tego React wydziela duże bloki (> ~12 KB, np. całe case study) na koniec HTML
        // w formacie strumieniowym: na miejscu zostaje „loading…”, a treść podmienia skrypt.
        // Statyczny plik nie potrzebuje strumieniowania — wszystko ląduje od razu na swoim miejscu.
        { progressiveChunkSize: Infinity },
    )
    let html = ''
    for await (const chunk of prelude) html += chunk
    return html
}
