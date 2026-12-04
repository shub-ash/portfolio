import { useRef } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import { cn, prefersReducedMotion } from '@/lib/env'
import { experience, metrics, type MetricViz } from '@/data/site'
import { Counter } from '@/components/ui/Counter'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { SplitText } from '@/components/ui/SplitText'
import { trackSpotlight } from '@/lib/spotlight'

/* Each visual is a literal picture of its number — nothing decorative is implied. */

function YearsViz() {
  const now = new Date().getFullYear()
  const years = Array.from({ length: now - experience.startYear + 1 }, (_, i) => experience.startYear + i)
  return (
    <div className="flex items-end gap-1.5">
      {years.map((year, i) => (
        <div key={year} className="flex flex-1 flex-col gap-2">
          <div
            data-viz-grow="y"
            className="origin-bottom rounded-sm bg-acid"
            style={{ height: `${1.25 + i * 0.6}rem`, opacity: 0.35 + (0.65 * (i + 1)) / years.length }}
          />
          <span className="font-mono text-[0.625rem] text-ash">&rsquo;{String(year).slice(2)}</span>
        </div>
      ))}
    </div>
  )
}

function ReductionViz() {
  return (
    <div className="space-y-3 font-mono text-[0.625rem] uppercase tracking-[0.14em] text-ash">
      <div>
        <p className="mb-1.5">Before</p>
        <div data-viz-grow="x" className="h-3 w-full origin-left rounded-sm bg-bone/20" />
      </div>
      <div>
        <p className="mb-1.5 text-bone">After</p>
        <div className="relative h-3 w-full">
          <div data-viz-grow="x" className="h-3 w-[60%] origin-left rounded-sm bg-acid" />
          <div className="absolute inset-y-0 left-[60%] right-0 rounded-sm border border-dashed border-bone/25" />
        </div>
      </div>
    </div>
  )
}

function CoverageViz() {
  return (
    <div className="grid w-full max-w-[15rem] grid-cols-10 gap-1">
      {Array.from({ length: 100 }, (_, i) => (
        <span
          key={i}
          data-viz-dot
          className={cn('aspect-square rounded-[2px]', i < 80 ? 'bg-acid' : 'border border-bone/25')}
        />
      ))}
    </div>
  )
}

function TeamViz() {
  const members = [28, 76, 124, 172]
  return (
    <svg viewBox="0 0 200 92" className="w-full max-w-[16rem]" fill="none">
      {members.map((x) => (
        <path
          key={x}
          data-viz-draw
          d={`M100 20 C100 46 ${x} 40 ${x} 66`}
          stroke="rgb(236 235 228 / 0.3)"
          strokeWidth="1"
          pathLength={1}
          strokeDasharray="1"
        />
      ))}
      <circle cx="100" cy="14" r="9" fill="#c8ff2e" />
      {members.map((x) => (
        <circle key={x} data-viz-dot cx={x} cy="76" r="8" stroke="#ecebe4" strokeWidth="1.25" />
      ))}
    </svg>
  )
}

const VIZ: Record<MetricViz, () => React.JSX.Element> = {
  years: YearsViz,
  reduction: ReductionViz,
  coverage: CoverageViz,
  team: TeamViz,
}

export function Impact() {
  const root = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      if (prefersReducedMotion()) return
      gsap.utils.toArray<HTMLElement>('[data-metric]').forEach((card) => {
        const st = { trigger: card, start: 'top 82%', once: true }
        const q = gsap.utils.selector(card)
        // Each card only contains some of these marks — skip empty selections.
        const from = (selector: string, vars: gsap.TweenVars) => {
          const targets = q(selector)
          if (targets.length) gsap.from(targets, { ...vars, scrollTrigger: st })
        }
        from('[data-viz-grow="x"]', { scaleX: 0, duration: 1.6, ease: 'expo.inOut', stagger: 0.15 })
        from('[data-viz-grow="y"]', { scaleY: 0, duration: 1.2, stagger: 0.08 })
        from('[data-viz-dot]', {
          autoAlpha: 0,
          scale: 0.4,
          transformOrigin: '50% 50%',
          duration: 0.5,
          stagger: { each: 0.012, from: 'start' },
        })
        from('[data-viz-draw]', { strokeDashoffset: 1, duration: 1.4, ease: 'expo.inOut', stagger: 0.08 })
      })
    },
    { scope: root },
  )

  return (
    <section
      ref={root}
      id="impact"
      aria-labelledby="impact-title"
      className="relative border-t border-line bg-coal py-28 md:py-44"
    >
      <div className="shell">
        <SectionHeader index="02" label="Impact" id="impact-title">
          <SplitText text="Numbers that" />{' '}
          <span className="mask-line">
            <span data-split-unit className="serif-accent text-acid">
              held up
            </span>
          </span>{' '}
          <SplitText text="in production." />
        </SectionHeader>

        <ul className="mt-20 grid border-l border-t border-line md:mt-32 md:grid-cols-2">
          {metrics.map((metric, i) => {
            const Viz = VIZ[metric.viz]
            return (
              <li
                key={metric.label}
                data-metric
                onPointerMove={trackSpotlight}
                className="group relative flex flex-col justify-between gap-12 border-b border-r border-line p-7 transition-colors duration-700 hover:bg-char md:min-h-[26rem] md:p-10 xl:p-14"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                  style={{
                    background:
                      'radial-gradient(26rem circle at var(--mx, 50%) var(--my, 50%), rgb(200 255 46 / 0.1), transparent 65%)',
                  }}
                />
                <div className="flex items-start justify-between gap-6">
                  <h3 className="eyebrow max-w-[14rem] leading-relaxed">
                    <span className="mb-2 block text-acid">0{i + 1}</span>
                    {metric.label}
                  </h3>
                  <div className="flex w-[46%] max-w-[16rem] justify-end" aria-hidden="true">
                    <Viz />
                  </div>
                </div>
                <div>
                  <p className="display flex items-start text-[clamp(6rem,15vw,15rem)] leading-[0.78] tabular-nums">
                    <Counter value={metric.value} />
                    {metric.suffix ? (
                      <span className="ml-[0.04em] mt-[0.06em] text-[0.42em] text-acid">{metric.suffix}</span>
                    ) : null}
                  </p>
                  <p className="mt-6 text-sm text-ash md:text-base">{metric.detail}</p>
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
