import '@fontsource/ibm-plex-mono/400.css'
import '@fontsource/ibm-plex-mono/700.css'
import '@fontsource/press-start-2p/400.css'
import '@fontsource/doto/900.css'
import '@fontsource/space-grotesk/400.css'
import '@fontsource/space-grotesk/500.css'
import '@fontsource/space-grotesk/700.css'
import './style.css'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'

const root = document.getElementById('root')
const app = (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
        <App />
    </BrowserRouter>
)

// Strony wygenerowane przy buildzie (scripts/prerender.js) mają już gotowy HTML — React go „ożywia”.
// Pusty #root (npm run dev, 404.html na GitHub Pages) — zwykły render od zera.
if (root.hasChildNodes()) hydrateRoot(root, app)
else createRoot(root).render(app)
