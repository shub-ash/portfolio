import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { gsap } from '@/lib/gsap'
import { cn, hasFinePointer, prefersReducedMotion } from '@/lib/env'
import {
  projects,
  techCategories,
  technologies,
  type Tech,
  type TechCategoryId,
} from '@/data/site'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { SplitText } from '@/components/ui/SplitText'

const EASE = [0.16, 1, 0.3, 1] as const

/** Ring radius (as % of the orbit's width), revolution time and direction. */
const RINGS = [
  { radius: 17, duration: 80, reverse: false },
  { radius: 31, duration: 120, reverse: true },
  { radius: 45, duration: 160, reverse: false },
] as const

/** How far the orbital plane leans back, in degrees (0 = face-on). */
const TILT = 58
/** Undoes the plane's lean so nodes and the core stand up facing the viewer. */
const UPRIGHT = 'rotateX(calc(var(--tilt) * -1)) rotateY(calc(var(--yaw) * -1))'

const categoryLabel = (id: TechCategoryId) => techCategories.find((c) => c.id === id)!.label

/** Projects from the case studies whose listed stack includes this technology. */
const usedIn = (tech: Tech) => projects.filter((p) => p.tech.includes(tech.name)).map((p) => p.name)

/**
 * The technology universe as a 3D orbit: three rings on a tilted plane, with
 * each node standing upright. The plane leans toward the pointer, hovering
 * pauses it, and it can be grabbed and turned by hand.
 */
function Orbit({
  selected,
  category,
  onSelect,
}: {
  selected: Tech | null
  category: TechCategoryId | null
  onSelect: (tech: Tech) => void
}) {
  const [paused, setPaused] = useState(false)
  const [dragging, setDragging] = useState(false)
  const view = useRef<HTMLDivElement>(null)
  const plane = useRef<HTMLDivElement>(null)
  const spin = useRef({ angle: 0, velocity: 0, frame: 0 })
  const rings = useMemo(
    () => RINGS.map((ring, i) => ({ ...ring, items: technologies.filter((t) => t.ring === i) })),
    [],
  )

  useEffect(() => () => cancelAnimationFrame(spin.current.frame), [])

  // The plane leans toward the pointer, as if looking into a model.
  useEffect(() => {
    const el = view.current
    if (!el || prefersReducedMotion() || !hasFinePointer()) return
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const nx = ((e.clientX - r.left) / r.width) * 2 - 1
      const ny = ((e.clientY - r.top) / r.height) * 2 - 1
      gsap.to(el, {
        '--tilt': `${TILT - ny * 8}deg`,
        '--yaw': `${nx * 10}deg`,
        duration: 1,
        ease: 'power3.out',
        overwrite: 'auto',
      })
    }
    const onLeave = () =>
      gsap.to(el, { '--tilt': `${TILT}deg`, '--yaw': '0deg', duration: 1.4, ease: 'power3.out', overwrite: 'auto' })
    el.addEventListener('pointermove', onMove, { passive: true })
    el.addEventListener('pointerleave', onLeave)
    return () => {
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  // Grab the orbit and turn it by hand; it glides on after release.
  const onPointerDown = (e: React.PointerEvent) => {
    const el = plane.current
    const box = view.current
    if (!el || !box || e.pointerType === 'touch' || e.button !== 0) return
    const rect = box.getBoundingClientRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    // The plane is foreshortened vertically; measure angles in its own space.
    const squash = Math.cos((TILT * Math.PI) / 180)
    const angleAt = (p: { clientX: number; clientY: number }) =>
      (Math.atan2((p.clientY - cy) / squash, p.clientX - cx) * 180) / Math.PI
    const s = spin.current
    const turn = (delta: number) => {
      s.angle += delta
      el.style.setProperty('--drag', `${s.angle}deg`)
    }
    cancelAnimationFrame(s.frame)
    s.velocity = 0
    let last = angleAt(e)
    let stamp = performance.now()

    const move = (ev: PointerEvent) => {
      const now = angleAt(ev)
      let delta = now - last
      if (delta > 180) delta -= 360
      if (delta < -180) delta += 360
      last = now
      const t = performance.now()
      s.velocity = (delta / Math.max(1, t - stamp)) * 16
      stamp = t
      setDragging(true)
      turn(delta)
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      setDragging(false)
      if (prefersReducedMotion() || performance.now() - stamp > 90) return
      const glide = () => {
        s.velocity *= 0.95
        if (Math.abs(s.velocity) < 0.02) return
        turn(s.velocity)
        s.frame = requestAnimationFrame(glide)
      }
      s.frame = requestAnimationFrame(glide)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }

  return (
    // Input lives on this flat box: the tilted plane would otherwise sit in
    // front of the lower half of every node and swallow the pointer.
    <div
      ref={view}
      className={cn(
        'orbit @container relative mx-auto aspect-[10/7] w-full max-w-[46rem] select-none perspective-[1600px]',
        dragging ? 'cursor-grabbing' : 'cursor-grab',
      )}
      style={{ '--tilt': `${TILT}deg`, '--yaw': '0deg' } as React.CSSProperties}
      data-paused={paused || dragging}
      data-cursor="Drag"
      onPointerDown={onPointerDown}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div
        ref={plane}
        className="pointer-events-none absolute left-0 top-1/2 aspect-square w-full transform-3d"
        style={{ transform: 'translateY(-50%) rotateY(var(--yaw)) rotateX(var(--tilt))' }}
      >
        {/* Light pooled on the orbital plane */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[3%] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgb(200 255 46 / 0.1), rgb(200 255 46 / 0.025) 38%, transparent 66%)',
          }}
        />

        {/* Core, standing upright at the centre */}
        <div
          className="absolute left-1/2 top-1/2 transform-3d"
          style={{ transform: `translate(-50%, -50%) ${UPRIGHT}` }}
        >
          <div className="relative flex size-[14cqw] items-center justify-center rounded-full bg-acid text-ink shadow-[0_0_90px_rgb(200_255_46/0.35)]">
            <span className="display text-[4.4cqw] leading-none">SR</span>
            <span className="absolute -inset-[2.5cqw] rounded-full border border-acid/25" aria-hidden="true" />
          </div>
        </div>

        <div className="absolute inset-0 transform-3d" style={{ rotate: 'var(--drag, 0deg)' }}>
          {rings.map((ring, ri) => (
            // preserve-3d makes this the containing block for the ring, so it must fill the plane
            <div key={ri} className="absolute inset-0 transform-3d">
              <div
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border',
                  ri === 1 ? 'border-dashed border-bone/20' : 'border-bone/15',
                )}
                style={{ width: `${ring.radius * 2}cqw`, height: `${ring.radius * 2}cqw` }}
              />
              <ul
                className={cn(
                  'absolute left-1/2 top-1/2 size-0 transform-3d',
                  ring.reverse ? 'animate-spin-rev' : 'animate-spin-slow',
                )}
                style={{ '--dur': `${ring.duration}s` } as React.CSSProperties}
              >
                {ring.items.map((tech, i) => {
                  const angle = (360 / ring.items.length) * i + ri * 24
                  const isSelected = selected?.name === tech.name
                  const dimmed = category !== null && category !== tech.category
                  return (
                    <li
                      key={tech.name}
                      className="absolute left-0 top-0 transform-3d"
                      style={{
                        transform: `rotate(${angle}deg) translateX(${ring.radius}cqw) rotate(${-angle}deg)`,
                      }}
                    >
                      <div
                        className="-translate-x-1/2 -translate-y-1/2 transform-3d"
                        // Float each node just above the plane so it stands clear of it.
                        style={{ rotate: 'calc(var(--drag, 0deg) * -1)', transform: 'translateZ(16px)' }}
                      >
                        <button
                          type="button"
                          onPointerEnter={() => onSelect(tech)}
                          onFocus={() => onSelect(tech)}
                          onClick={() => onSelect(tech)}
                          aria-pressed={isSelected}
                          aria-label={`${tech.name} — ${categoryLabel(tech.category)}`}
                          className={cn(
                            'group pointer-events-auto block outline-none transform-3d',
                            ring.reverse ? 'animate-spin-slow' : 'animate-spin-rev',
                          )}
                          style={{ '--dur': `${ring.duration}s` } as React.CSSProperties}
                        >
                          {/* The pill itself stands upright; opacity lives here so the 3D chain stays intact */}
                          <span
                            className={cn(
                              'flex items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1.5 font-mono text-[0.6875rem] tracking-wide transition-[color,background-color,border-color,opacity,box-shadow] duration-500',
                              'group-focus-visible:ring-2 group-focus-visible:ring-acid group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-ink',
                              isSelected
                                ? 'border-acid bg-acid text-ink'
                                : 'border-bone/15 bg-coal text-bone group-hover:border-acid',
                              dimmed && !isSelected && 'opacity-25',
                            )}
                            style={{ transform: UPRIGHT }}
                          >
                            <span
                              aria-hidden="true"
                              className={cn(
                                'size-1.5 rounded-full transition-colors duration-500',
                                isSelected ? 'bg-ink' : 'bg-acid',
                              )}
                            />
                            {tech.short ?? tech.name}
                          </span>
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function Detail({ tech }: { tech: Tech | null }) {
  const used = tech ? usedIn(tech) : []
  return (
    <div className="relative min-h-[15rem]" aria-live="polite">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={tech?.name ?? 'empty'}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.35, ease: EASE }}
        >
          {tech ? (
            <>
              <p className="eyebrow text-acid">{categoryLabel(tech.category)}</p>
              <h3 className="display mt-3 text-[clamp(2.5rem,4.6vw,4.5rem)]">{tech.name}</h3>
              <p className="mt-5 max-w-md text-lg leading-relaxed text-ash">{tech.description}</p>
              {used.length ? (
                <p className="eyebrow mt-6 leading-relaxed">
                  Used on <span className="text-bone">{used.join(' · ')}</span>
                </p>
              ) : null}
            </>
          ) : (
            <>
              <p className="eyebrow">Explore</p>
              <h3 className="display mt-3 text-[clamp(2.5rem,4.6vw,4.5rem)] text-bone/30">
                Pick a node
              </h3>
              <p className="mt-5 max-w-md text-lg leading-relaxed text-ash">
                Hover or focus any technology in the orbit to see what it is and where it shows up
                in my work.
              </p>
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

/** Touch / small-screen layout: the same data as tappable clusters. */
function Clusters({
  selected,
  onSelect,
}: {
  selected: Tech | null
  onSelect: (tech: Tech | null) => void
}) {
  return (
    <div className="space-y-10">
      {techCategories.map((cat) => {
        const items = technologies.filter((t) => t.category === cat.id)
        const open = selected && selected.category === cat.id ? selected : null
        return (
          <section key={cat.id} aria-label={cat.label} className="border-t border-line pt-5" data-reveal>
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="display text-3xl">{cat.label}</h3>
              <p className="eyebrow text-right">{cat.blurb}</p>
            </div>
            <ul className="mt-5 flex flex-wrap gap-2">
              {items.map((tech) => {
                const isOpen = open?.name === tech.name
                return (
                  <li key={tech.name}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => onSelect(isOpen ? null : tech)}
                      className={cn(
                        'rounded-full border px-4 py-2.5 font-mono text-xs tracking-wide transition-colors duration-300',
                        isOpen ? 'border-acid bg-acid text-ink' : 'border-bone/20 text-bone',
                      )}
                    >
                      {tech.name}
                    </button>
                  </li>
                )
              })}
            </ul>
            <AnimatePresence initial={false}>
              {open ? (
                <motion.div
                  key={open.name}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.4, ease: EASE }}
                  className="overflow-hidden"
                  aria-live="polite"
                >
                  <p className="pt-4 leading-relaxed text-ash">
                    <span className="text-bone">{open.name}.</span> {open.description}
                  </p>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </section>
        )
      })}
    </div>
  )
}

export function TechUniverse() {
  const [selected, setSelected] = useState<Tech | null>(null)
  const [category, setCategory] = useState<TechCategoryId | null>(null)

  return (
    <section id="stack" aria-labelledby="stack-title" className="relative overflow-hidden py-28 md:py-44">
      <div className="shell">
        <SectionHeader index="03" label="Technology universe" id="stack-title">
          <SplitText text="The stack," />{' '}
          <span className="mask-line">
            <span data-split-unit className="serif-accent text-acid">
              in orbit.
            </span>
          </span>
        </SectionHeader>

        {/* Desktop: orbit + detail panel */}
        <div className="mt-24 hidden items-center gap-10 lg:grid lg:grid-cols-12">
          <div className="lg:col-span-7" data-reveal>
            <Orbit selected={selected} category={category} onSelect={setSelected} />
            <p className="eyebrow mt-6 text-center" aria-hidden="true">
              Drag to turn the orbit &middot; hover a node to inspect
            </p>
          </div>

          <div className="lg:col-span-5 xl:col-span-4 xl:col-start-9">
            <Detail tech={selected} />

            <div className="mt-10 border-t border-line pt-6" data-reveal>
              <p className="eyebrow mb-4" id="cluster-filter">
                Highlight a cluster
              </p>
              <ul className="flex flex-wrap gap-2" aria-labelledby="cluster-filter">
                {techCategories.map((cat) => {
                  const on = category === cat.id
                  const count = technologies.filter((t) => t.category === cat.id).length
                  return (
                    <li key={cat.id}>
                      <button
                        type="button"
                        aria-pressed={on}
                        onClick={() => setCategory(on ? null : cat.id)}
                        className={cn(
                          'flex items-center gap-2 rounded-full border px-4 py-2 font-mono text-[0.6875rem] uppercase tracking-[0.12em] transition-colors duration-300',
                          on
                            ? 'border-bone bg-bone text-ink'
                            : 'border-bone/20 text-ash hover:border-bone hover:text-bone',
                        )}
                      >
                        {cat.label}
                        <span className={on ? 'text-ink/60' : 'text-acid'}>{count}</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          </div>
        </div>

        {/* Tablet / mobile: clusters */}
        <div className="mt-16 lg:hidden">
          <Clusters selected={selected} onSelect={setSelected} />
        </div>
      </div>
    </section>
  )
}
