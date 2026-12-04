import { useRef } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import { prefersReducedMotion } from '@/lib/env'
import { profile } from '@/data/site'

const ROWS = 4

function Row() {
  return (
    <span className="flex shrink-0 items-center">
      {profile.tagline.map((phrase, i) => (
        <span key={phrase} className="flex items-center">
          <span className={i === 1 ? 'serif-accent px-[0.12em] text-[1.04em] text-acid' : undefined}>
            {phrase}
          </span>
          <span
            aria-hidden="true"
            className="mx-[0.45em] inline-block size-[0.16em] rounded-full bg-acid"
          />
        </span>
      ))}
    </span>
  )
}

/**
 * Tagline band. Drifts on its own, then takes its speed, direction and lean
 * from the scroll: scroll faster and it races, scroll up and it reverses.
 * Hovering slows it down so it can be read.
 */
export function Marquee() {
  const root = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const el = track.current
      if (!el || prefersReducedMotion()) return
      gsap.fromTo(
        '[data-marquee-skew]',
        { xPercent: 4 },
        {
          xPercent: -8,
          ease: 'none',
          scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'bottom top', scrub: 0.6 },
        },
      )

      const setX = gsap.quickSetter(el, 'x', 'px')
      const setSkew = gsap.quickSetter(el, 'skewX', 'deg')
      let rowWidth = el.scrollWidth / ROWS
      const ro = new ResizeObserver(() => (rowWidth = el.scrollWidth / ROWS))
      ro.observe(el)

      let x = 0
      let dir = -1
      let boost = 0
      let skew = 0
      let pace = 1
      let hovered = false
      let lastY = window.scrollY
      const enter = () => (hovered = true)
      const leave = () => (hovered = false)
      root.current?.addEventListener('pointerenter', enter)
      root.current?.addEventListener('pointerleave', leave)

      const tick = (_time: number, deltaMs: number) => {
        const dt = Math.min(deltaMs, 50) / 1000
        const y = window.scrollY
        const dy = y - lastY
        lastY = y
        if (dy) dir = dy > 0 ? -1 : 1
        boost += (Math.min(Math.abs(dy), 140) - boost) * 0.12
        pace += ((hovered ? 0.2 : 1) - pace) * 0.08
        skew += (gsap.utils.clamp(-9, 9, dy * -0.22) - skew) * 0.12
        x = gsap.utils.wrap(-rowWidth, 0, x + dir * ((rowWidth / 18) * dt * pace + boost * 0.55))
        setX(x)
        setSkew(skew)
      }
      gsap.ticker.add(tick)
      return () => {
        gsap.ticker.remove(tick)
        ro.disconnect()
        root.current?.removeEventListener('pointerenter', enter)
        root.current?.removeEventListener('pointerleave', leave)
      }
    },
    { scope: root },
  )

  return (
    <div ref={root} className="overflow-hidden border-y border-line py-6 md:py-9">
      <p className="sr-only">{profile.tagline.join(' ')}</p>
      <div data-marquee-skew aria-hidden="true">
        <div ref={track} className="display flex w-max text-[clamp(2.5rem,7vw,7rem)] will-change-transform">
          {Array.from({ length: ROWS }, (_, i) => (
            <Row key={i} />
          ))}
        </div>
      </div>
    </div>
  )
}
