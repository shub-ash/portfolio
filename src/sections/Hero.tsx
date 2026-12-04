import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUpRight, Download } from 'lucide-react'
import { gsap, useGSAP } from '@/lib/gsap'
import { hasFinePointer, prefersReducedMotion } from '@/lib/env'
import { profile } from '@/data/site'
import { Button } from '@/components/ui/Button'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { Magnetic } from '@/components/ui/Magnetic'
import { SplitText } from '@/components/ui/SplitText'

const HeroScene = lazy(() => import('@/components/three/HeroScene'))

/** Static stand-in while the WebGL chunk loads, or if WebGL is unavailable. */
function SceneFallback() {
  return (
    <div
      aria-hidden="true"
      className="absolute left-1/2 top-[30%] size-[min(70vw,34rem)] -translate-x-1/2 -translate-y-1/2 rounded-full border border-bone/10 lg:left-[72%] lg:top-1/2"
      style={{
        background:
          'radial-gradient(circle at 35% 30%, rgb(200 255 46 / 0.18), rgb(23 24 21 / 0.9) 45%, transparent 70%)',
      }}
    />
  )
}

/** Scales the heading so its longest line spans the container exactly. */
function useFitText(
  container: React.RefObject<HTMLElement | null>,
  heading: React.RefObject<HTMLElement | null>,
  line: React.RefObject<HTMLElement | null>,
) {
  useLayoutEffect(() => {
    const c = container.current
    const h = heading.current
    const l = line.current
    if (!c || !h || !l) return
    const fit = () => {
      h.style.fontSize = '100px'
      const ratio = c.clientWidth / l.getBoundingClientRect().width
      h.style.fontSize = `${Math.floor(100 * ratio * 0.995 * 100) / 100}px`
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(c)
    document.fonts?.ready.then(fit)
    return () => ro.disconnect()
  }, [container, heading, line])
}

const ACCENT_WORDS = new Set(['complex', 'ideas', 'scalable'])

export function Hero({ ready }: { ready: boolean }) {
  const root = useRef<HTMLElement>(null)
  const fitBox = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const longLine = useRef<HTMLSpanElement>(null)
  const glow = useRef<HTMLDivElement>(null)
  const intro = useRef<gsap.core.Timeline | null>(null)
  const [reduced] = useState(prefersReducedMotion)
  const [sceneReady, setSceneReady] = useState(false)

  useFitText(fitBox, heading, longLine)

  useGSAP(
    () => {
      if (reduced) return

      // Entrance — built paused, played once the preloader lifts.
      const tl = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' } })
      tl.from('[data-hero-name] [data-split-unit]', {
        yPercent: 112,
        duration: 1.5,
        stagger: 0.028,
      })
        .from('[data-hero-intro] [data-split-unit]', { yPercent: 115, duration: 1.2, stagger: 0.045 }, 0.35)
        .from('[data-hero-fade]', { y: 24, autoAlpha: 0, duration: 1.2, stagger: 0.08 }, 0.6)
        .from('[data-hero-rule]', { scaleX: 0, duration: 1.6, ease: 'expo.inOut' }, 0.3)
      intro.current = tl

      // Exit — the type drifts up and the stage dims as the page scrolls on.
      gsap.to('[data-hero-content]', {
        yPercent: -14,
        autoAlpha: 0.15,
        ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true },
      })
      gsap.to('[data-hero-stage]', {
        autoAlpha: 0,
        ease: 'none',
        scrollTrigger: { trigger: root.current, start: '55% top', end: 'bottom top', scrub: true },
      })
    },
    { scope: root },
  )

  useEffect(() => {
    if (ready) intro.current?.play()
  }, [ready])

  // Ambient light that trails the pointer.
  useEffect(() => {
    const el = glow.current
    const section = root.current
    if (!el || !section || reduced || !hasFinePointer()) return
    const xTo = gsap.quickTo(el, 'x', { duration: 1.4, ease: 'power3.out' })
    const yTo = gsap.quickTo(el, 'y', { duration: 1.4, ease: 'power3.out' })
    const onMove = (e: PointerEvent) => {
      const r = section.getBoundingClientRect()
      xTo(e.clientX - r.left - r.width / 2)
      yTo(e.clientY - r.top - r.height / 2)
    }
    section.addEventListener('pointermove', onMove, { passive: true })
    return () => section.removeEventListener('pointermove', onMove)
  }, [reduced])

  return (
    <section
      ref={root}
      id="top"
      aria-labelledby="hero-title"
      className="relative flex min-h-svh flex-col overflow-hidden"
    >
      {/* Stage: ambient light + WebGL */}
      <div data-hero-stage className="absolute inset-0" aria-hidden="true">
        <div
          ref={glow}
          className="absolute left-1/2 top-1/2 -ml-[45vmax] -mt-[45vmax] size-[90vmax] rounded-full opacity-70"
          style={{
            background:
              'radial-gradient(circle, rgb(200 255 46 / 0.075) 0%, rgb(200 255 46 / 0.02) 32%, transparent 60%)',
          }}
        />
        <div
          className="absolute inset-0 transition-opacity duration-[1800ms] ease-out"
          style={{ opacity: sceneReady && ready ? 1 : 0 }}
        >
          <ErrorBoundary fallback={<SceneFallback />}>
            <Suspense fallback={null}>
              <HeroScene reducedMotion={reduced} onReady={() => setSceneReady(true)} />
            </Suspense>
          </ErrorBoundary>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink to-transparent" />
      </div>

      <div
        data-hero-content
        className="shell relative z-10 flex flex-1 flex-col pb-6 pt-24 md:pb-8 md:pt-28"
      >
        <div className="eyebrow flex items-start justify-between gap-6" data-hero-fade>
          <p>
            {profile.title}
            <br />
            <span className="text-bone/70">Portfolio</span>
          </p>
          <p className="text-right">
            {profile.location}
            <br />
            <span className="text-bone/70">13.08&deg; N, 80.27&deg; E</span>
          </p>
        </div>

        <div className="mt-auto max-w-[34rem] pt-[34svh] lg:pt-10">
          <p
            data-hero-intro
            className="display-soft text-[clamp(1.75rem,3.6vw,3.25rem)] text-bone"
          >
            <SplitText
              text={profile.heroIntro}
              renderWord={(word) =>
                ACCENT_WORDS.has(word.replace(/[^a-z]/gi, '').toLowerCase()) ? (
                  <span className="serif-accent text-[1.08em] text-acid">{word}</span>
                ) : (
                  word
                )
              }
            />
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3" data-hero-fade>
            <Magnetic>
              <Button href="#contact" icon={<ArrowUpRight size={15} aria-hidden="true" />}>
                Let&rsquo;s talk
              </Button>
            </Magnetic>
            <Magnetic>
              <Button
                href={profile.resumeUrl}
                download={profile.resumeFileName}
                variant="outline"
                icon={<Download size={15} aria-hidden="true" />}
              >
                Download r&eacute;sum&eacute;
              </Button>
            </Magnetic>
          </div>
        </div>

        <div ref={fitBox} className="mt-8 md:mt-10">
          <h1
            id="hero-title"
            ref={heading}
            data-hero-name
            className="display select-none text-[13.6vw]"
          >
            <span className="block whitespace-nowrap">
              <SplitText text="SHUBASH" by="chars" />
            </span>
            <span className="block whitespace-nowrap">
              <span ref={longLine} className="inline-block">
                <SplitText text="RAVICHANDRAN" by="chars" />
                <span className="mask-line" aria-hidden="true">
                  <span data-split-unit className="text-acid">
                    .
                  </span>
                </span>
              </span>
            </span>
          </h1>
        </div>

        <div
          data-hero-rule
          aria-hidden="true"
          className="mt-5 h-px origin-left bg-line md:mt-6"
        />
        <div
          className="mt-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-3"
          data-hero-fade
        >
          <p className="max-w-[26rem] text-sm text-ash md:text-[0.9375rem]">{profile.heroSupport}</p>
          {profile.available ? (
            <a
              href="#contact"
              className="eyebrow flex items-center gap-2.5 text-bone transition-colors hover:text-acid"
            >
              <span className="size-2 animate-pulse-dot rounded-full bg-acid" aria-hidden="true" />
              {profile.availabilityLabel}
            </a>
          ) : null}
          <a href="#about" className="eyebrow group hidden items-center gap-3 md:flex">
            Scroll
            <span className="relative block h-8 w-px overflow-hidden bg-line" aria-hidden="true">
              <span className="absolute inset-0 animate-[scroll-hint_1.8s_var(--ease-expo)_infinite] bg-acid" />
            </span>
            <ArrowDown size={13} aria-hidden="true" className="text-ash" />
          </a>
        </div>
      </div>
    </section>
  )
}
