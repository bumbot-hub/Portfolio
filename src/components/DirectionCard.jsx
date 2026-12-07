import './DirectionCard.css'

// Karta „odrzucony kierunek”: obrazek, nazwa, jedno zdanie dlaczego, etykieta REJECTED.
// src: ścieżka względem public/; null = placeholder z nazwą. reason: string albo JSX.
export default function DirectionCard({ src, name, reason, ratio = '4/3' }) {
    return (
        <figure className="dcard">
            <div className="dcard__img" style={{ aspectRatio: ratio }}>
                {src
                    ? <img src={`${import.meta.env.BASE_URL}${src}`} alt={`Rejected direction: ${name}`} loading="lazy" />
                    : <span className="dcard__ph mono">[{name}]</span>}
                <span className="dcard__tag mono">REJECTED</span>
            </div>
            <figcaption className="dcard__body">
                <h3 className="dcard__name">{name}</h3>
                <p className="dcard__reason">{reason}</p>
            </figcaption>
        </figure>
    )
}
