import { useRef } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import { cn, prefersReducedMotion } from '@/lib/env'
import { projects, type Project } from '@/data/site'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { SplitText } from '@/components/ui/SplitText'
import { ProjectPreview } from './work/Previews'

function CaseStudy({ project, flip }: { project: Project; flip: boolean }) {
  return (
    <article
      data-case
      aria-labelledby={`case-${project.id}`}
      className="relative border-t border-line py-20 md:py-32"
    >
      {/* Ghost index drifting behind the title */}
      <span
        aria-hidden="true"
        data-parallax="0.35"
        className="display text-outline pointer-events-none absolute right-0 top-10 select-none text-[clamp(10rem,30vw,30rem)] opacity-50 [--outline-fill:var(--color-coal)]"
      >
        {project.index}
      </span>

      <div className="relative">
        <p className="eyebrow flex items-center gap-3" data-reveal>
          <span className="shrink-0 whitespace-nowrap text-acid">Case {project.index}</span>
          <span className="h-px w-8 shrink-0 bg-line" aria-hidden="true" />
          {project.title}
        </p>
        <h3
          id={`case-${project.id}`}
          data-split-reveal
          className="display mt-6 max-w-[16ch] text-balance text-[clamp(3.25rem,10.5vw,11rem)]"
        >
          <SplitText text={project.name} />
        </h3>
      </div>

      <div className="relative mt-14 grid gap-12 md:mt-20 lg:grid-cols-12 lg:gap-10">
        <div
          data-case-preview
          className={cn('lg:sticky lg:top-28 lg:col-span-7 lg:self-start', flip && 'lg:order-2 lg:col-start-6')}
        >
          <ProjectPreview id={project.id} figure={project.index} />
        </div>

        <div className={cn('lg:col-span-5', flip ? 'lg:order-1 lg:col-start-1 lg:pr-6' : 'lg:pl-6')}>
          {project.description ? (
            <p className="display-soft text-[clamp(1.5rem,2.3vw,2.25rem)] text-bone" data-reveal>
              {project.description}
            </p>
          ) : (
            <p className="display-soft text-[clamp(1.5rem,2.3vw,2.25rem)] text-bone" data-reveal>
              {project.title}.
            </p>
          )}

          <div className="mt-10" data-reveal>
            <h4 className="eyebrow">Technology</h4>
            <ul className="mt-4 flex flex-wrap gap-2">
              {project.tech.map((t) => (
                <li
                  key={t}
                  className="rounded-full border border-bone/20 px-3.5 py-1.5 font-mono text-[0.6875rem] tracking-wide text-bone"
                >
                  {t}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-12">
            <h4 className="eyebrow" data-reveal>
              My contributions
            </h4>
            <ol className="mt-4">
              {project.contributions.map((c, i) => (
                <li
                  key={c}
                  data-reveal
                  data-reveal-delay={i * 0.06}
                  className="group flex gap-5 border-t border-line py-5 last:border-b"
                >
                  <span className="pt-1 font-mono text-[0.6875rem] text-acid">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="text-base leading-relaxed text-bone/85 transition-colors duration-300 group-hover:text-bone md:text-lg">
                    {c}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </article>
  )
}

export function Work() {
  const root = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      if (prefersReducedMotion()) return
      // Each preview opens like a shutter as it enters.
      gsap.utils.toArray<HTMLElement>('[data-case-preview]').forEach((el) => {
        gsap.fromTo(
          el,
          { clipPath: 'inset(12% 8% 12% 8% round 16px)', scale: 1.04 },
          {
            clipPath: 'inset(0% 0% 0% 0% round 16px)',
            scale: 1,
            ease: 'none',
            scrollTrigger: { trigger: el, start: 'top 95%', end: 'top 45%', scrub: 0.5 },
          },
        )
      })
    },
    { scope: root },
  )

  return (
    <section ref={root} id="work" aria-labelledby="work-title" className="relative border-t border-line bg-coal pt-28 md:pt-44">
      <div className="shell">
        <SectionHeader index="04" label="Selected work" id="work-title" className="pb-20 md:pb-32">
          <SplitText text="Three platforms," />{' '}
          <span className="mask-line">
            <span data-split-unit className="serif-accent text-acid">
              shipped.
            </span>
          </span>
        </SectionHeader>

        {projects.map((project, i) => (
          <CaseStudy key={project.id} project={project} flip={i % 2 === 1} />
        ))}
      </div>
    </section>
  )
}
