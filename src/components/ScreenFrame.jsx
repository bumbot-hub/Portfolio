import './ScreenFrame.css'

// Neutralna ramka ekranu PC (bez cudzych marek — sama forma) na zrzut aplikacji.
// kind:  'browser' → okno przeglądarki z paskiem adresu (aplikacje webowe)
//        'window'  → okno aplikacji desktopowej z tytułem
// label: tekst w pasku adresu / tytule okna (opcjonalny)
// ratio: proporcje obszaru ekranu, domyślnie 16/10
// children: zawartość ekranu (img, placeholder, BeforeAfter, AnnotatedShot…)
export default function ScreenFrame({ kind = 'browser', label = '', ratio = '16/10', children }) {
    return (
        <div className={`screen screen--${kind}`} style={{ '--screen-ratio': ratio }}>
            <div className="screen__bar" aria-hidden="true">
                <span className="screen__dots"><i /><i /><i /></span>
                {kind === 'browser'
                    ? <span className="screen__address mono">{label}</span>
                    : <span className="screen__title mono">{label}</span>}
            </div>
            <div className="screen__body">{children}</div>
        </div>
    )
}

// Gotowe warianty do przekazania jako `frame` (np. w AnnotatedShot)
export const BrowserFrame = (props) => <ScreenFrame kind="browser" {...props} />
export const WindowFrame = (props) => <ScreenFrame kind="window" {...props} />
