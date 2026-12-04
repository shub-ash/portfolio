import { useEffect, type ReactNode } from 'react'
import Lenis from 'lenis'
import { gsap, ScrollTrigger } from '@/lib/gsap'
import { prefersReducedMotion } from '@/lib/env'

let lenis: Lenis | null = null

/** Scroll to an element or position, through Lenis when it is active. */
export function scrollToTarget(target: string | number) {
  if (lenis) {
    lenis.scrollTo(target, { duration: 1.4 })
    return
  }
  if (typeof target === 'number') window.scrollTo({ top: target })
  else document.querySelector(target)?.scrollIntoView()
}

/**
 * Lenis smooth scrolling driven by the GSAP ticker so ScrollTrigger and the
 * scroll position always update in the same frame. Skipped entirely for
 * reduced-motion users, who get native scrolling.
 */
export function SmoothScroll({ paused, children }: { paused: boolean; children: ReactNode }) {
  useEffect(() => {
    if (prefersReducedMotion()) return

    const instance = new Lenis({ lerp: 0.1, anchors: { duration: 1.4 } })
    lenis = instance
    instance.on('scroll', ScrollTrigger.update)

    const tick = (time: number) => instance.raf(time * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)

    return () => {
      gsap.ticker.remove(tick)
      instance.destroy()
      lenis = null
    }
  }, [])

  useEffect(() => {
    document.documentElement.style.overflow = paused ? 'hidden' : ''
    if (paused) lenis?.stop()
    else lenis?.start()
  }, [paused])

  return <>{children}</>
}
