import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { scramble } from './scramble.js'

gsap.registerPlugin(ScrollTrigger)

// Animacje podstron case study (HOTB, Neuro Randki, Brain Palette). Elementy oznaczasz w JSX atrybutem data-anim:
//   data-anim="hero"     → dzieci wchodzą po kolei zaraz po wejściu na stronę
//   data-anim="fade"     → element wjeżdża od dołu, gdy pojawi się na ekranie
//   data-anim="stagger"  → dzieci wjeżdżają po kolei, gdy kontener pojawi się na ekranie
//   data-anim="cascade"  → każde dziecko wjeżdża osobno, gdy samo pojawi się na ekranie (przy scrollu)
//   data-anim="type"     → linie (li) „wypisują się” jak w terminalu
//   data-anim="scramble" → tekst „dekoduje się” z losowych znaków
//   data-anim="stage"    → obiekty sceny z mockupami (Stage.jsx) wchodzą po kolei, warstwa po warstwie
// Przy prefers-reduced-motion nic się nie animuje — treść jest widoczna od razu.

const UP = { y: 28, opacity: 0, duration: 0.7, ease: 'power3.out', clearProps: 'transform,opacity' }
const onEnter = (trigger, start = 'top 85%') => ({ trigger, start, once: true })

export default function useCaseAnimations() {
    const ref = useRef(null)

    useLayoutEffect(() => {
        const root = ref.current
        if (!root) return
        const mm = gsap.matchMedia()

        mm.add({
            motion: '(prefers-reduced-motion: no-preference)',
        }, (ctx) => {
            const { motion } = ctx.conditions
            if (!motion) return
            const q = gsap.utils.selector(root)

            // --- hero: od razu po wejściu ---
            q('[data-anim="hero"]').forEach((el) => {
                gsap.from(el.children, { ...UP, stagger: 0.09, delay: 0.1 })
            })
            q('[data-anim="scramble"]').forEach((el) => scramble(el, { duration: 1.4, delay: 0.2 }))

            // --- pojedyncze elementy ---
            q('[data-anim="fade"]').forEach((el) => {
                gsap.from(el, { ...UP, scrollTrigger: onEnter(el) })
            })

            // --- grupy po kolei ---
            q('[data-anim="stagger"]').forEach((el) => {
                gsap.from(el.children, { ...UP, duration: 0.6, stagger: 0.09, scrollTrigger: onEnter(el) })
            })

            // --- kaskada: dzieci pojawiają się pojedynczo (1, chwila, 2, …) w miarę scrollowania.
            //     CASCADE_START  → gdzie na ekranie musi dojść góra kontenera, żeby ruszyło pierwsze dziecko
            //     CASCADE_IN_ROW → px scrolla między dziećmi w tym samym rzędzie siatki (A→B, C→D)
            //     CASCADE_ROW    → px scrolla, gdy kolejne dziecko zaczyna nowy rząd (B→C)
            //     Przy szybkim scrollu i tak wchodzą jedno po drugim, z odstępem CASCADE_GAP s. ---
            const CASCADE_START = '60%'
            const CASCADE_IN_ROW = 90
            const CASCADE_ROW = 220
            const CASCADE_GAP = 0.6
            q('[data-anim="cascade"]').forEach((el) => {
                const items = gsap.utils.toArray(el.children)
                gsap.set(items, { y: 70, opacity: 0, filter: 'blur(6px)' })
                // przesunięcia liczone z faktycznego układu (desktop 2 kolumny, telefon 1) — od nowa przy każdym refreshu
                const offsetOf = (i) => {
                    let off = 0
                    for (let k = 1; k <= i; k++) {
                        off += items[k].offsetTop === items[k - 1].offsetTop ? CASCADE_IN_ROW : CASCADE_ROW
                    }
                    return off
                }
                let nextAt = 0
                items.forEach((item, i) => {
                    ScrollTrigger.create({
                        trigger: el, start: () => `top+=${offsetOf(i)} ${CASCADE_START}`, once: true,
                        invalidateOnRefresh: true,
                        onEnter: () => {
                            const now = gsap.ticker.time
                            const delay = Math.max(0, nextAt - now)
                            nextAt = now + delay + CASCADE_GAP
                            gsap.to(item, {
                                y: 0, opacity: 1, filter: 'blur(0px)', duration: 1.3, ease: 'expo.out', delay,
                                clearProps: 'transform,opacity,filter',
                            })
                        },
                    })
                })
            })

            // --- scena z mockupami (Stage.jsx): obiekty wchodzą po kolei od tylnej warstwy do przedniej,
            //     a przednia warstwa (data-drop, np. naklejki) „spada na stół” z lekkim obrotem.
            //     Na telefonie to samo dotyczy kart karuzeli (po kolei). ---
            q('[data-anim="stage"]').forEach((el) => {
                const items = gsap.utils.toArray(el.querySelectorAll('[data-stage-item]'))
                    .sort((a, b) => Number(a.dataset.z) - Number(b.dataset.z))
                const tl = gsap.timeline({ scrollTrigger: onEnter(el, 'top 70%') })
                items.forEach((item, i) => {
                    const vars = item.dataset.drop != null
                        ? { y: -60, opacity: 0, rotation: gsap.utils.random(-25, 25), duration: 0.7, ease: 'back.out(1.8)' }
                        : { y: 40, opacity: 0, duration: 0.8, ease: 'power3.out' }
                    tl.from(item, { ...vars, clearProps: 'transform,opacity' }, i * 0.11)
                })
            })

            // --- terminal: linie wypisują się od lewej ---
            q('[data-anim="type"]').forEach((el) => {
                gsap.fromTo(el.querySelectorAll(':scope > li'),
                    { clipPath: 'inset(0 100% 0 0)' },
                    {
                        clipPath: 'inset(0 0% 0 0)', duration: 0.9, ease: 'steps(36)', stagger: 0.7, delay: 0.2,
                        clearProps: 'clipPath', scrollTrigger: onEnter(el),
                    })
            })

            ScrollTrigger.refresh()

            return () => q('[data-anim="scramble"]').forEach((el) => {
                if (el.firstChild && el.dataset.scramble != null) el.firstChild.nodeValue = el.dataset.scramble
            })
        })

        return () => mm.revert()
    }, [])

    return ref
}
