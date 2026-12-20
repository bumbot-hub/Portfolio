// Obraz, który hero zamienia na znaki: Twój obraz z src/content/hero.jpg (albo .png/.webp/.avif).
// Bez niego rysuje się neutralny gradient zastępczy.

const files = import.meta.glob<string>('/src/content/hero.{jpg,jpeg,png,webp,avif}', {
  eager: true,
  query: '?url',
  import: 'default',
})

export const heroImageUrl: string | null = Object.values(files)[0] ?? null

/** Rysuje obraz źródłowy na cały ekran (vw × vh w px CSS). */
export function paintHeroSource(g: CanvasRenderingContext2D, vw: number, vh: number, img: HTMLImageElement | null): void {
  const mobile = vw < 700
  g.fillStyle = '#050506'
  g.fillRect(0, 0, vw, vh)
  if (img) {
    // jak object-fit: cover: obraz wypełnia ekran, nadmiar po bokach albo u góry/dołu jest przycinany
    const s = Math.max(vw / img.naturalWidth, vh / img.naturalHeight)
    const w = img.naturalWidth * s, h = img.naturalHeight * s
    g.drawImage(img, (vw - w) / 2, (vh - h) / 2, w, h)
  } else {
    paintPlaceholder(g, vw, vh, mobile)
  }
  // przyciemnienie pod imieniem, żeby tekst był czytelny
  const shade = mobile ? g.createLinearGradient(0, vh, 0, vh * 0.45) : g.createLinearGradient(0, vh, vw * 0.55, vh * 0.4)
  shade.addColorStop(0, 'rgba(5,5,6,.88)')
  shade.addColorStop(1, 'rgba(5,5,6,0)')
  g.fillStyle = shade
  g.fillRect(0, 0, vw, vh)
}

/** Obraz zastępczy: miękka jasna plama przechodząca w ciemność. Czeka na hero.jpg. */
function paintPlaceholder(g: CanvasRenderingContext2D, vw: number, vh: number, mobile: boolean) {
  const cx = mobile ? vw * 0.5 : vw * 0.66
  const cy = mobile ? vh * 0.38 : vh * 0.45
  const r = Math.max(vw, vh) * 0.75
  const glow = g.createRadialGradient(cx, cy, 0, cx, cy, r)
  glow.addColorStop(0, '#9c9c96')
  glow.addColorStop(0.35, '#3a3a3e')
  glow.addColorStop(1, '#050506')
  g.fillStyle = glow
  g.fillRect(0, 0, vw, vh)
}
