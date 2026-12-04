import { useEffect, useRef, useState } from 'react'
import { gsap } from '@/lib/gsap'
import { hasFinePointer, prefersReducedMotion } from '@/lib/env'

const INTERACTIVE = 'a, button, [role="button"], input, textarea, label, [data-cursor]'

/**
 * Custom cursor: a precise dot plus a trailing ring that grows over interactive
 * elements and can show a short label via `data-cursor="Label"`.
 * Only mounts for mouse/trackpad users who have not asked for reduced motion.
 */
export function Cursor() {
  const [enabled, setEnabled] = useState(false)
  const dot = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  const label = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    setEnabled(hasFinePointer() && !prefersReducedMotion())
  }, [])

  useEffect(() => {
    if (!enabled || !dot.current || !ring.current) return
    const root = document.documentElement
    root.classList.add('has-cursor')

    const d = dot.current
    const r = ring.current
    gsap.set([d, r], { xPercent: -50, yPercent: -50, autoAlpha: 0 })

    const dx = gsap.quickTo(d, 'x', { duration: 0.08, ease: 'power3.out' })
    const dy = gsap.quickTo(d, 'y', { duration: 0.08, ease: 'power3.out' })
    const rx = gsap.quickTo(r, 'x', { duration: 0.45, ease: 'power3.out' })
    const ry = gsap.quickTo(r, 'y', { duration: 0.45, ease: 'power3.out' })

    let visible = false
    let state = ''

    const setState = (next: 'idle' | 'hover' | 'label', text = '') => {
      const key = next + text
      if (key === state) return
      state = key
      if (label.current) label.current.textContent = text
      gsap.to(r, {
        scale: next === 'label' ? 3.4 : next === 'hover' ? 1.9 : 1,
        backgroundColor: next === 'label' ? 'rgba(200,255,46,1)' : 'rgba(200,255,46,0)',
        borderColor: next === 'idle' ? 'rgba(236,235,228,0.5)' : 'rgba(200,255,46,1)',
        duration: 0.45,
        ease: 'expo.out',
        overwrite: 'auto',
      })
      gsap.to(d, { scale: next === 'idle' ? 1 : 0, duration: 0.3, overwrite: 'auto' })
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      dx(e.clientX)
      dy(e.clientY)
      rx(e.clientX)
      ry(e.clientY)
      if (!visible) {
        visible = true
        gsap.to([d, r], { autoAlpha: 1, duration: 0.3 })
      }
      const target = (e.target as Element | null)?.closest?.(INTERACTIVE)
      const text = target?.closest<HTMLElement>('[data-cursor]')?.dataset.cursor
      if (text) setState('label', text)
      else if (target) setState('hover')
      else setState('idle')
    }
    const onLeave = () => {
      visible = false
      gsap.to([d, r], { autoAlpha: 0, duration: 0.3 })
    }
    const onDown = () => gsap.to(r, { scale: '*=0.8', duration: 0.15 })
    const onUp = () => {
      state = ''
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('pointerup', onUp)
    root.addEventListener('pointerleave', onLeave)
    return () => {
      root.classList.remove('has-cursor')
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      root.removeEventListener('pointerleave', onLeave)
    }
  }, [enabled])

  if (!enabled) return null

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[100]">
      <div
        ref={ring}
        className="absolute left-0 top-0 flex size-9 items-center justify-center rounded-full border border-bone/50"
      >
        <span
          ref={label}
          className="font-mono text-[3.5px] font-semibold uppercase tracking-[0.12em] text-ink"
        />
      </div>
      <div ref={dot} className="absolute left-0 top-0 size-1.5 rounded-full bg-acid" />
    </div>
  )
}
