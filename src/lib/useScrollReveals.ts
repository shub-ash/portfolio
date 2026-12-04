import type { RefObject } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap'
import { prefersReducedMotion } from '@/lib/env'

/**
 * Wires up the declarative scroll animations used across sections:
 *   [data-reveal]        fade + rise when scrolled into view
 *   [data-split-reveal]  staggered mask reveal of its [data-split-unit] children
 *   [data-parallax="n"]  scrubbed vertical drift, n = strength (e.g. 0.2)
 * Content is fully visible by default; these only add motion on top.
 */
export function useScrollReveals(scope: RefObject<HTMLElement | null>) {
  useGSAP(
    () => {
      if (prefersReducedMotion()) return

      gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el) => {
        gsap.from(el, {
          y: 36,
          autoAlpha: 0,
          duration: 1.2,
          delay: Number(el.dataset.revealDelay ?? 0),
          scrollTrigger: { trigger: el, start: 'top 90%', once: true },
        })
      })

      gsap.utils.toArray<HTMLElement>('[data-split-reveal]').forEach((el) => {
        const units = el.querySelectorAll('[data-split-unit]')
        if (!units.length) return
        gsap.from(units, {
          yPercent: 115,
          duration: 1.2,
          stagger: 0.07,
          scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        })
      })

      gsap.utils.toArray<HTMLElement>('[data-parallax]').forEach((el) => {
        const strength = Number(el.dataset.parallax) || 0.15
        gsap.fromTo(
          el,
          { yPercent: strength * 100 },
          {
            yPercent: -strength * 100,
            ease: 'none',
            scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true },
          },
        )
      })

      // Web fonts change text metrics — re-measure once they are in.
      document.fonts?.ready.then(() => ScrollTrigger.refresh())
    },
    { scope },
  )
}
