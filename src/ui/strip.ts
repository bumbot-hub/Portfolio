// Pasek z ekranami przesuwany w bok (sekcja z `device` i `images` w project.ts).
//
// Przesuwa go sama przeglądarka (palec, gładzik, klawisze), a tu są tylko strzałki. Gdy wszystko się mieści, znikają.

export const stripHtml = (figures: string) =>
  `<div class="strip"><div class="strip-row">${figures}</div>` +
  `<div class="cnav strip-nav"><button data-slide="-1" aria-label="Previous screen">←</button><button data-slide="1" aria-label="Next screen">→</button></div></div>`

/** Ożywia paski w pop-upie `scroller`. Wołaj init() po każdym wstawieniu nowej treści. */
export function createStrips(scroller: HTMLElement) {
  function update(x: HTMLElement) {
    const row = x.querySelector<HTMLElement>('.strip-row')!
    const [prev, next] = Array.from(x.querySelectorAll<HTMLButtonElement>('[data-slide]'))
    const max = row.scrollWidth - row.clientWidth
    prev!.disabled = row.scrollLeft < 4
    next!.disabled = row.scrollLeft > max - 4
    x.querySelector<HTMLElement>('.strip-nav')!.hidden = max < 4
  }
  const all = () => Array.from(scroller.querySelectorAll<HTMLElement>('.strip'))

  scroller.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-slide]')
    const row = b?.closest('.strip')?.querySelector<HTMLElement>('.strip-row')
    if (!b || !row) return
    const [first, second] = Array.from(row.children) as HTMLElement[]
    const step = second ? second.offsetLeft - first!.offsetLeft : row.clientWidth
    row.scrollBy({ left: Number(b.dataset.slide) * step })
  })
  addEventListener('resize', () => all().forEach(update))

  return {
    init() {
      for (const x of all()) {
        x.querySelector('.strip-row')!.addEventListener('scroll', () => update(x), { passive: true })
        update(x)
      }
    },
  }
}
