// Obraz, który hero zamienia na znaki: Twoje zdjęcie (src/content/hero.jpg) albo chromowany znak.

const files = import.meta.glob<string>('/src/content/hero.{jpg,jpeg,png,webp,avif}', {
  eager: true,
  query: '?url',
  import: 'default',
})

export const heroImageUrl: string | null = Object.values(files)[0] ?? null

/** Rysuje obraz źródłowy na cały ekran (vw × vh w px CSS). */
export function paintHeroSource(g: CanvasRenderingContext2D, vw: number, vh: number, img: HTMLImageElement | null): void {
  const mobile = vw < 700
  if (img) {
    // jak object-fit: cover
    const s = Math.max(vw / img.naturalWidth, vh / img.naturalHeight)
    const w = img.naturalWidth * s, h = img.naturalHeight * s
    g.fillStyle = '#050506'
    g.fillRect(0, 0, vw, vh)
    g.drawImage(img, (vw - w) / 2, (vh - h) / 2, w, h)
  } else {
    paintMark(g, vw, vh, mobile)
  }
  // przyciemnienie pod imieniem, żeby tekst był czytelny
  const shade = mobile ? g.createLinearGradient(0, vh, 0, vh * 0.45) : g.createLinearGradient(0, vh, vw * 0.55, vh * 0.4)
  shade.addColorStop(0, 'rgba(5,5,6,.88)')
  shade.addColorStop(1, 'rgba(5,5,6,0)')
  g.fillStyle = shade
  g.fillRect(0, 0, vw, vh)
}

/** Obraz zastępczy: duży chromowany znak (dwa łuki) na fioletowym tle. */
function paintMark(g: CanvasRenderingContext2D, vw: number, vh: number, mobile: boolean) {
  const bg = g.createLinearGradient(0, 0, vw, vh)
  bg.addColorStop(0, '#2a1f5c')
  bg.addColorStop(0.6, '#0d0b18')
  bg.addColorStop(1, '#050506')
  g.fillStyle = bg
  g.fillRect(0, 0, vw, vh)

  const cx = mobile ? vw * 0.5 : vw * 0.66
  const cy = mobile ? vh * 0.38 : vh * 0.5
  const size = mobile ? Math.min(vw * 1.1, vh * 0.6) : Math.min(vw * 0.6, vh * 1.05)
  const k = size / 40 // znak jest zaprojektowany na siatce 40×40

  const glow = g.createRadialGradient(cx, cy, 0, cx, cy, size * 0.8)
  glow.addColorStop(0, 'rgba(91,75,255,.45)')
  glow.addColorStop(1, 'rgba(91,75,255,0)')
  g.fillStyle = glow
  g.fillRect(0, 0, vw, vh)

  const chrome = (colors: string[], angle: number) => {
    const q = typeof g.createConicGradient === 'function'
      ? g.createConicGradient(angle, cx, cy)
      : g.createLinearGradient(cx - size / 2, cy - size / 2, cx + size / 2, cy + size / 2)
    colors.forEach((c, i) => q.addColorStop(i / (colors.length - 1), c))
    return q
  }

  g.lineWidth = 5.5 * k
  g.strokeStyle = chrome(['#ffffff', '#9aa0ff', '#141221', '#e9ffd6', '#5d616c', '#ffffff', '#3a1f6e', '#ff9ad5', '#ffffff'], 0.8)
  g.beginPath()
  g.arc(cx - 3 * k, cy, 15 * k, Math.PI / 2, Math.PI * 1.5)
  g.stroke()

  g.strokeStyle = chrome(['#f6ffe0', '#c8ff3a', '#2f3d08', '#eaffb5', '#8fb81f', '#f6ffe0'], 2.2)
  g.beginPath()
  g.arc(cx + 3 * k, cy, 9 * k, -Math.PI / 2, Math.PI / 2)
  g.stroke()

  g.lineWidth = 1.2 * k
  g.strokeStyle = 'rgba(255,255,255,.8)'
  g.beginPath()
  g.arc(cx - 3 * k, cy, 17 * k, 2.1, 2.7)
  g.stroke()
}
