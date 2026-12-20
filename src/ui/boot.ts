// Ekran ładowania. Pokazuje prawdziwy postęp wczytywania okładek, ale nie krócej niż MIN ms,
// żeby nie mignął.

import { reducedMotion } from '../lib/motion'

const MIN = 600

export function createBoot(el: HTMLElement, label: HTMLElement) {
  const t0 = performance.now()
  let target = 0

  const tick = (now: number) => {
    const p = Math.min(target, (now - t0) / MIN)
    label.textContent = `Calibrating lens ${Math.round(p * 100)}%`
    if (p >= 1) el.classList.add('off')
    else requestAnimationFrame(tick)
  }
  if (!reducedMotion) requestAnimationFrame(tick)

  return {
    progress(p: number) {
      target = Math.max(target, Math.min(1, p))
    },
    done() {
      target = 1
      if (reducedMotion) el.classList.add('off')
    },
  }
}
