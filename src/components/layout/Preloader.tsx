import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { gsap } from '@/lib/gsap'
import { profile } from '@/data/site'

/**
 * Short intro curtain. Counts to 100 while web fonts load (capped so a slow
 * font request can never hold the page hostage), then lifts.
 */
export function Preloader({ onDone }: { onDone: () => void }) {
  const [show, setShow] = useState(true)
  const count = useRef<HTMLSpanElement>(null)
  const bar = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let cancelled = false
    const state = { v: 0 }
    const render = () => {
      if (count.current) count.current.textContent = String(Math.round(state.v)).padStart(3, '0')
      if (bar.current) bar.current.style.transform = `scaleX(${state.v / 100})`
    }
    const fonts = Promise.race([
      document.fonts?.ready ?? Promise.resolve(),
      new Promise((r) => setTimeout(r, 2500)),
    ])
    const tween = gsap.to(state, { v: 82, duration: 1.1, ease: 'power2.out', onUpdate: render })

    fonts.then(() => {
      if (cancelled) return
      tween.kill()
      gsap.to(state, {
        v: 100,
        duration: 0.55,
        ease: 'power2.inOut',
        onUpdate: render,
        onComplete: () => {
          if (cancelled) return
          setShow(false)
          onDone()
        },
      })
    })

    return () => {
      cancelled = true
      gsap.killTweensOf(state)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <AnimatePresence>
      {show ? (
        <motion.div
          key="preloader"
          role="status"
          aria-label="Loading portfolio"
          className="fixed inset-0 z-[90] flex flex-col justify-between bg-ink p-[clamp(1.25rem,4vw,4rem)]"
          exit={{ y: '-100%' }}
          transition={{ duration: 0.95, ease: [0.76, 0, 0.24, 1] }}
        >
          <div className="eyebrow flex justify-between">
            <span>{profile.name}</span>
            <span>Portfolio</span>
          </div>
          <div>
            <div className="flex items-end justify-between">
              <p className="eyebrow max-w-[14rem] leading-relaxed">
                {profile.tagline.join(' ')}
              </p>
              <span
                ref={count}
                aria-hidden="true"
                className="display text-[clamp(5rem,18vw,16rem)] tabular-nums text-bone"
              >
                000
              </span>
            </div>
            <div className="mt-6 h-px w-full bg-line">
              <div ref={bar} className="h-px origin-left scale-x-0 bg-acid" />
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
