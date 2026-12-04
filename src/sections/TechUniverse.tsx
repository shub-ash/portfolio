import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { cn } from '@/lib/env'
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

const categoryLabel = (id: TechCategoryId) => techCategories.find((c) => c.id === id)!.label

/** Projects from the case studies whose listed stack includes this technology. */
const usedIn = (tech: Tech) => projects.filter((p) => p.tech.includes(tech.name)).map((p) => p.name)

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
  const rings = useMemo(
    () => RINGS.map((ring, i) => ({ ...ring, items: technologies.filter((t) => t.ring === i) })),
    [],
  )

  return (
    <div
      className="orbit @container relative mx-auto aspect-square w-full max-w-[44rem]"
      data-paused={paused}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {/* Core */}
      <div className="absolute left-1/2 top-1/2 flex size-[14cqw] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-acid text-ink">
        <span className="display text-[4.4cqw] leading-none">SR</span>
        <span className="absolute -inset-[2.5cqw] rounded-full border border-acid/25" aria-hidden="true" />
      </div>

      {rings.map((ring, ri) => (
        <div key={ri}>
          <div
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border',
              ri === 1 ? 'border-dashed border-bone/15' : 'border-bone/10',
            )}
            style={{ width: `${ring.radius * 2}cqw`, height: `${ring.radius * 2}cqw` }}
          />
          <ul
            className={cn(
              'absolute left-1/2 top-1/2 size-0',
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
                  className="absolute left-0 top-0"
                  style={{
                    transform: `rotate(${angle}deg) translateX(${ring.radius}cqw) rotate(${-angle}deg)`,
                  }}
                >
                  <div className="-translate-x-1/2 -translate-y-1/2">
                    <button
                      type="button"
                      onPointerEnter={() => onSelect(tech)}
                      onFocus={() => onSelect(tech)}
                      onClick={() => onSelect(tech)}
                      aria-pressed={isSelected}
                      aria-label={`${tech.name} — ${categoryLabel(tech.category)}`}
                      className={cn(
                        'group flex items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1.5 font-mono text-[0.6875rem] tracking-wide transition-[color,background-color,border-color,opacity] duration-500',
                        ring.reverse ? 'animate-spin-slow' : 'animate-spin-rev',
                        isSelected
                          ? 'border-acid bg-acid text-ink'
                          : 'border-bone/15 bg-coal text-bone hover:border-acid',
                        dimmed && !isSelected && 'opacity-25',
                      )}
                      style={{ '--dur': `${ring.duration}s` } as React.CSSProperties}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          'size-1.5 rounded-full transition-colors duration-500',
                          isSelected ? 'bg-ink' : 'bg-acid',
                        )}
                      />
                      {tech.short ?? tech.name}
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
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
