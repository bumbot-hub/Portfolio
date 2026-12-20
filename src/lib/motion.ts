/** Użytkownik prosi system o mniej ruchu: animacje skracamy do zera. */
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches

/** Wolny start, szybki środek, miękkie lądowanie. Używane w przejściu hero ↔ siatka. */
export const easeInOutCubic = (x: number): number => (x < 0.5 ? 4 * x * x * x : 1 - (2 - 2 * x) ** 3 / 2)
