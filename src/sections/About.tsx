import { useRef } from 'react'
import { gsap, useGSAP } from '@/lib/gsap'
import { prefersReducedMotion } from '@/lib/env'
import { about, profile } from '@/data/site'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { SplitText } from '@/components/ui/SplitText'

export function About() {
  const root = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      if (prefersReducedMotion()) return
      // The statement "reads itself" as it travels up the viewport.
      gsap.fromTo(
        '[data-about-word]',
        { opacity: 0.14 },
        {
          opacity: 1,
          ease: 'none',
          stagger: 0.5,
          scrollTrigger: {
            trigger: '[data-about-statement]',
            start: 'top 78%',
            end: 'bottom 45%',
            scrub: 0.4,
          },
        },
      )
      gsap.from('[data-about-rule]', {
        scaleX: 0,
        duration: 1.6,
        ease: 'expo.inOut',
        stagger: 0.12,
        scrollTrigger: { trigger: '[data-about-chapters]', start: 'top 82%', once: true },
      })
    },
    { scope: root },
  )

  return (
    <section ref={root} id="about" aria-labelledby="about-title" className="relative py-28 md:py-44">
      <div className="shell">
        <SectionHeader index="01" label="About" id="about-title">
          <SplitText text="Engineer by craft," />{' '}
          <SplitText text="builder by" />{' '}
          <span className="mask-line">
            <span data-split-unit className="serif-accent text-acid">
              instinct.
            </span>
          </span>
        </SectionHeader>

        <div className="mt-20 grid gap-10 md:mt-32 md:grid-cols-12 md:gap-8">
          <p className="eyebrow md:col-span-3 md:pt-3" data-reveal>
            The short version
          </p>
          <p
            data-about-statement
            className="display-soft text-[clamp(1.75rem,4.1vw,4.25rem)] md:col-span-9"
          >
            {about.statement.split(' ').map((word, i) => (
              <span key={i} data-about-word>
                {word}{' '}
              </span>
            ))}
          </p>
        </div>

        <div className="mt-16 grid md:mt-24 md:grid-cols-12 md:gap-8">
          <p
            className="max-w-xl text-lg leading-relaxed text-ash md:col-span-6 md:col-start-4 md:text-xl"
            data-reveal
          >
            {profile.positioning}
          </p>
        </div>

        {/* Three chapters: where, with what, how */}
        <div data-about-chapters className="mt-24 grid gap-16 md:mt-40 lg:grid-cols-3 lg:gap-10">
          <article>
            <div data-about-rule className="h-px origin-left bg-bone/25" aria-hidden="true" />
            <p className="eyebrow mt-5 flex justify-between" data-reveal>
              <span>Domains</span>
              <span className="text-acid">A</span>
            </p>
            <ul className="mt-10 space-y-1">
              {about.domains.map((domain, i) => (
                <li
                  key={domain}
                  data-reveal
                  data-reveal-delay={i * 0.08}
                  className="display text-[clamp(2rem,3.4vw,3.5rem)] leading-[0.95] text-bone transition-colors duration-500 hover:text-acid"
                >
                  {domain}
                </li>
              ))}
            </ul>
          </article>

          <article className="lg:mt-24">
            <div data-about-rule className="h-px origin-left bg-bone/25" aria-hidden="true" />
            <p className="eyebrow mt-5 flex justify-between" data-reveal>
              <span>Specialized in</span>
              <span className="text-acid">B</span>
            </p>
            <ul className="mt-10 flex flex-wrap gap-2.5">
              {about.coreStack.map((tech, i) => (
                <li
                  key={tech}
                  data-reveal
                  data-reveal-delay={i * 0.05}
                  className="rounded-full border border-bone/20 px-5 py-2.5 font-mono text-xs tracking-wide text-bone transition-colors duration-500 hover:border-acid hover:bg-acid hover:text-ink"
                >
                  {tech}
                </li>
              ))}
            </ul>
          </article>

          <article className="lg:mt-48">
            <div data-about-rule className="h-px origin-left bg-bone/25" aria-hidden="true" />
            <p className="eyebrow mt-5 flex justify-between" data-reveal>
              <span>Experienced in</span>
              <span className="text-acid">C</span>
            </p>
            <ol className="mt-8">
              {about.practice.map((item, i) => (
                <li
                  key={item}
                  data-reveal
                  data-reveal-delay={i * 0.05}
                  className="group flex items-baseline gap-5 border-b border-line py-4 text-lg text-bone/90 md:text-xl"
                >
                  <span className="font-mono text-[0.6875rem] text-ash transition-colors duration-300 group-hover:text-acid">
                    0{i + 1}
                  </span>
                  <span className="transition-transform duration-500 ease-expo group-hover:translate-x-2">
                    {item}
                  </span>
                </li>
              ))}
            </ol>
          </article>
        </div>
      </div>
    </section>
  )
}
