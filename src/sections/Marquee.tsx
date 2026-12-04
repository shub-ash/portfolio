import { useRef } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import { prefersReducedMotion } from '@/lib/env'
import { profile } from '@/data/site'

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

/** Tagline band. Drifts on its own and leans into the scroll direction. */
export function Marquee() {
  const root = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      if (prefersReducedMotion()) return
      gsap.fromTo(
        '[data-marquee-skew]',
        { xPercent: 4 },
        {
          xPercent: -8,
          ease: 'none',
          scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'bottom top', scrub: 0.6 },
        },
      )
    },
    { scope: root },
  )

  return (
    <div ref={root} className="overflow-hidden border-y border-line py-6 md:py-9">
      <p className="sr-only">{profile.tagline.join(' ')}</p>
      <div data-marquee-skew aria-hidden="true">
        <div
          className="display flex w-max animate-marquee text-[clamp(2.5rem,7vw,7rem)]"
          style={{ '--dur': '36s' } as React.CSSProperties}
        >
          <Row />
          <Row />
          <Row />
          <Row />
        </div>
      </div>
    </div>
  )
}
