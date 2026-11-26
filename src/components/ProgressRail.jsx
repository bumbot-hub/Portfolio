import './ProgressRail.css'

// Pionowy pasek postępu przy sekcji projektów: linia + kropka na każdy projekt, bez napisów.
// Przejrzane = wypełnione, aktualny = większa limonkowa kropka.
export default function ProgressRail({ count, active, progress }) {
    return (
        <aside className="rail" aria-hidden="true">
            <div className="rail-track">
                <span className="rail-line" />
                <span className="rail-fill" style={{ height: `${progress}%` }} />
                {Array.from({ length: count }, (_, i) => (
                    <span
                        key={i}
                        className={`rail-dot${i < active ? ' is-past' : ''}${i === active ? ' is-active' : ''}`}
                        style={{ top: `${count > 1 ? (i / (count - 1)) * 100 : 0}%` }}
                    />
                ))}
            </div>
        </aside>
    )
}
