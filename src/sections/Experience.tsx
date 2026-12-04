import { useRef } from 'react'
import { GraduationCap, MapPin } from 'lucide-react'
import { gsap, useGSAP } from '@/lib/gsap'
import { prefersReducedMotion } from '@/lib/env'
import { education, experience } from '@/data/site'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { SplitText } from '@/components/ui/SplitText'

export function Experience() {
  const root = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      if (prefersReducedMotion()) return
      // The spine of the timeline draws itself with the scroll.
      gsap.from('[data-timeline-line]', {
        scaleY: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: '[data-timeline]',
          start: 'top 70%',
          end: 'bottom 60%',
          scrub: 0.4,
        },
      })
      gsap.utils.toArray<HTMLElement>('[data-timeline-node]').forEach((node) => {
        gsap.from(node, {
          scale: 0,
          duration: 0.8,
          ease: 'back.out(2.5)',
          scrollTrigger: { trigger: node, start: 'top 72%', once: true },
        })
      })
    },
    { scope: root },
  )

  return (
    <section ref={root} id="experience" aria-labelledby="experience-title" className="relative py-28 md:py-44">
      <div className="shell">
        <SectionHeader index="05" label="Experience" id="experience-title">
          <SplitText text="Where the work" />{' '}
          <span className="mask-line">
            <span data-split-unit className="serif-accent text-acid">
              happened.
            </span>
          </span>
        </SectionHeader>

        <div data-timeline className="relative mt-20 md:mt-32">
          {/* Spine */}
          <div
            aria-hidden="true"
            className="absolute bottom-0 left-[5px] top-2 w-px bg-line md:left-[calc(25%+5px)]"
          >
            <div data-timeline-line className="size-full origin-top bg-acid" />
          </div>

          <ol className="space-y-24 md:space-y-36">
            {/* Role */}
            <li className="relative grid gap-6 pl-10 md:grid-cols-12 md:gap-8 md:pl-0">
              <span
                data-timeline-node
                aria-hidden="true"
                className="absolute left-0 top-2 size-[11px] rounded-full bg-acid ring-4 ring-ink md:left-1/4"
              />
              <div className="md:col-span-3 md:pr-8" data-reveal>
                <p className="eyebrow text-bone">{experience.duration}</p>
                <p className="eyebrow mt-2 flex items-center gap-1.5">
                  <MapPin size={12} aria-hidden="true" />
                  {experience.location}
                </p>
              </div>
              <div className="md:col-span-9 md:pl-14">
                <h3 className="display text-[clamp(2.5rem,6.5vw,7rem)]" data-split-reveal>
                  <SplitText text={experience.company} />
                </h3>
                <p className="display-soft mt-5 text-2xl text-acid md:text-3xl" data-reveal>
                  {experience.role}
                </p>
                <ul className="mt-12 grid gap-x-10 sm:grid-cols-2">
                  {experience.highlights.map((item, i) => (
                    <li
                      key={item}
                      data-reveal
                      data-reveal-delay={(i % 2) * 0.08}
                      className="group flex items-baseline gap-4 border-t border-line py-5 text-base text-bone/85 md:text-lg"
                    >
                      <span className="font-mono text-[0.6875rem] text-ash transition-colors duration-300 group-hover:text-acid">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </li>

            {/* Education */}
            <li className="relative grid gap-6 pl-10 md:grid-cols-12 md:gap-8 md:pl-0">
              <span
                data-timeline-node
                aria-hidden="true"
                className="absolute left-0 top-2 size-[11px] rounded-full border border-acid bg-ink ring-4 ring-ink md:left-1/4"
              />
              <div className="md:col-span-3 md:pr-8" data-reveal>
                <p className="eyebrow text-bone">Graduated {education.graduated}</p>
                <p className="eyebrow mt-2 flex items-center gap-1.5">
                  <GraduationCap size={13} aria-hidden="true" />
                  Education
                </p>
              </div>
              <div className="md:col-span-9 md:pl-14">
                <h3 className="display text-[clamp(2rem,4.5vw,4.5rem)]" data-split-reveal>
                  <SplitText text={education.degree} />
                </h3>
                <p className="display-soft mt-4 text-xl text-bone md:text-2xl" data-reveal>
                  {education.field}
                </p>
                <p className="mt-3 text-ash md:text-lg" data-reveal>
                  {education.school}
                </p>
              </div>
            </li>
          </ol>
        </div>
      </div>
    </section>
  )
}
