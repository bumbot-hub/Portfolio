// Lightbox: klik w grafikę w case study pokazuje ją całą, na pełnym ekranie.
// Strzałki (na ekranie i na klawiaturze) albo przesunięcie palcem: poprzednia / następna grafika projektu.
// Zamykanie: ×, Esc albo klik w tło.
//
// To natywny <dialog>, więc przeglądarka sama pilnuje fokusu, a po zamknięciu oddaje go klikniętej grafice.
// Powiększa się wszystko, co w src/ui/case.ts jest w przycisku .zoom (suwaki i plakat z warstwami nie są).

import { $, esc } from '../lib/dom'

const SWIPE = 50 // ile px palcem w bok, żeby zmienić grafikę

export function createLightbox(root: HTMLElement) {
  const box = document.createElement('dialog')
  box.className = 'lightbox'
  box.setAttribute('aria-label', 'Image viewer')
  let items: HTMLElement[] = []
  let at = 0

  function show(i: number) {
    at = (i + items.length) % items.length
    const item = items[at]!
    const img = item.querySelector('img')!
    const caption = item.dataset.cap ?? item.closest('figure')?.querySelector('figcaption')?.textContent ?? ''
    const many = items.length > 1
    box.querySelector('.lb-img')!.innerHTML = `<img src="${esc(img.currentSrc || img.src)}" alt="${esc(img.alt)}" draggable="false">`
    box.querySelector('.lb-cap')!.textContent = [caption, many ? `${at + 1}/${items.length}` : ''].filter(Boolean).join(' · ')
    box.querySelectorAll<HTMLElement>('[data-step]').forEach((b) => (b.hidden = !many))
  }

  box.innerHTML =
    `<div class="lb-img"></div><p class="lb-cap" aria-live="polite"></p>` +
    `<button class="lb-prev" data-step="-1" aria-label="Previous image">←</button>` +
    `<button class="lb-next" data-step="1" aria-label="Next image">→</button>` +
    `<button class="lb-x" data-shut aria-label="Close image">×</button>`

  function open(item: HTMLElement) {
    items = Array.from(root.querySelectorAll<HTMLElement>('.zoom'))
    // do strony trafia dopiero teraz: pop-up wyłącza (inert) wszystko, co było w body, gdy się otwierał
    document.body.append(box)
    show(items.indexOf(item))
    box.showModal()
    box.append($('cursor')) // dialog leży nad całą stroną, więc krzyżyk musi być w środku
  }
  box.addEventListener('close', () => {
    document.body.append($('cursor'))
    box.remove()
  })

  root.addEventListener('click', (e) => {
    const item = (e.target as Element).closest<HTMLElement>('.zoom')
    if (item) open(item)
  })
  box.addEventListener('click', (e) => {
    const t = e.target as Element
    const step = t.closest<HTMLElement>('[data-step]')?.dataset.step
    if (step) show(at + Number(step))
    else if (!t.closest('.lb-img img')) box.close()
  })

  // Najpierw my (capture), żeby Esc zamknął tylko lightbox, a nie cały projekt. Samo zamknięcie robi przeglądarka.
  addEventListener(
    'keydown',
    (e) => {
      if (!box.open) return
      e.stopPropagation()
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault()
        show(at + (e.key === 'ArrowLeft' ? -1 : 1))
      }
    },
    { capture: true },
  )

  // palec w bok; dwa palce to powiększanie strony, więc wtedy nic nie robimy
  let x0: number | null = null
  box.addEventListener('touchstart', (e) => (x0 = e.touches.length === 1 ? e.touches[0]!.clientX : null), { passive: true })
  box.addEventListener('touchend', (e) => {
    const dx = x0 === null ? 0 : e.changedTouches[0]!.clientX - x0
    x0 = null
    if (Math.abs(dx) > SWIPE && (visualViewport?.scale ?? 1) <= 1.01) show(at + (dx < 0 ? 1 : -1))
  })

  return {
    /** Zamyka lightbox razem z projektem (np. przycisk „wstecz” w przeglądarce). */
    close() {
      if (box.open) box.close()
    },
  }
}
