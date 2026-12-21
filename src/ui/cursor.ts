// Krzyżyk jako kursor myszy. CSS pokazuje go tylko przy myszy (na dotyku go nie ma)
// i chowa wtedy zwykłą strzałkę. Stany: .hot nad czymś klikalnym, .down przy wciśnięciu, .off poza oknem.

/** Co liczy się jako klikalne (kafel pod kursorem dostaje od siatki klasę .hot). */
const HOT = 'button:not(:disabled), a[href], #gl.hot'

export function createCursor(el: HTMLElement) {
  let x = -100, y = -100, drawnX = NaN, drawnY = NaN
  let target: Element | null = null, down = false, inside = false

  addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return
      x = e.clientX
      y = e.clientY
      target = e.target instanceof Element ? e.target : null
      inside = true
    },
    { passive: true },
  )
  addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') down = true
  })
  addEventListener('pointerup', () => {
    down = false
  })
  document.documentElement.addEventListener('mouseleave', () => {
    inside = false
  })

  // własna pętla, bo kursor ma działać od pierwszej chwili, zanim wczyta się reszta strony
  const frame = () => {
    if (x !== drawnX || y !== drawnY) {
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`
      drawnX = x
      drawnY = y
    }
    el.classList.toggle('hot', !down && !!target?.closest(HOT))
    el.classList.toggle('down', down)
    el.classList.toggle('off', !inside)
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
