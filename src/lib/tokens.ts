// Canvas i WebGL nie widzą zmiennych CSS, więc czytamy je stąd.
// Dzięki temu zmiana tokenu w style.css zmienia też kolory siatki, imienia w hero i linijki.

export const token = (name: string): string =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim()

const probe = document.createElement('canvas').getContext('2d')!

/** Dowolny kolor CSS → [r, g, b] w zakresie 0–1 (tak chce shader). */
export function rgb01(color: string): [number, number, number] {
  probe.fillStyle = '#000'
  probe.fillStyle = color // przeglądarka sama zamienia to na #rrggbb albo rgba(...)
  const v = String(probe.fillStyle)
  if (v.startsWith('#')) {
    return [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16) / 255) as [number, number, number]
  }
  const m = v.match(/[\d.]+/g)?.map(Number) ?? []
  return [(m[0] ?? 0) / 255, (m[1] ?? 0) / 255, (m[2] ?? 0) / 255]
}

/** Kolor z tokenu z przezroczystością, np. alpha('--ink', 0.4). */
export function alpha(name: string, a: number): string {
  const [r, g, b] = rgb01(token(name))
  return `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${a})`
}

export const fonts = () => ({
  sans: token('--font-sans') || 'system-ui, sans-serif',
  mono: token('--font-mono') || 'ui-monospace, monospace',
})
