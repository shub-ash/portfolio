import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUpRight, Download } from 'lucide-react'
import { gsap, useGSAP } from '@/lib/gsap'
import { cn, hasFinePointer, prefersReducedMotion } from '@/lib/env'
import { STACK_REQUEST_EVENT, sendStackRequest, stage } from '@/lib/stage'
import { profile, stackLayers, stackRequests } from '@/data/site'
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

type Trace = {
  id: number
  request: (typeof stackRequests)[number]
  hops: number
  done: boolean
}

/**
 * A tiny request log for the 3D model. Each request travels down through the
 * layers and back; the log ticks off every layer it passes, then prints the
 * response — always a fact from the profile.
 */
function RequestConsole({ fine }: { fine: boolean }) {
  const [trace, setTrace] = useState<Trace | null>(null)
  const sent = useRef(0)
  const tween = useRef<gsap.core.Tween | null>(null)

  useEffect(() => {
    const reduced = prefersReducedMotion()
    const run = () => {
      if (tween.current?.isActive()) return
      const id = sent.current++
      const request = stackRequests[id % stackRequests.length]
      let hops = 1
      setTrace({ id, request, hops, done: false })
      tween.current = gsap.fromTo(
        stage,
        { trace: 0 },
        {
          trace: 1,
          duration: reduced ? 0.01 : 2.6,
          ease: 'none',
          onUpdate: () => {
            const reached =
              stage.trace < 0.5
                ? Math.floor((stage.trace / 0.5) * (stackLayers.length - 1) + 0.001) + 1
                : stackLayers.length
            if (reached !== hops) {
              hops = reached
              setTrace((t) => (t && t.id === id ? { ...t, hops } : t))
            }
          },
          onComplete: () => {
            stage.trace = -1
            setTrace((t) => (t && t.id === id ? { ...t, hops: stackLayers.length, done: true } : t))
          },
        },
      )
    }
    window.addEventListener(STACK_REQUEST_EVENT, run)
    return () => {
      window.removeEventListener(STACK_REQUEST_EVENT, run)
      tween.current?.kill()
      stage.trace = -1
    }
  }, [])

  const current = trace ? stackLayers[Math.min(trace.hops, stackLayers.length) - 1] : null

  return (
    <div className="flex flex-col items-end text-right font-mono text-[0.625rem] leading-[1.6] tracking-[0.04em] text-ash md:text-[0.6875rem]">
      <button
        type="button"
        onClick={sendStackRequest}
        className="group flex items-center gap-2.5 rounded-full border border-acid/50 bg-ink/50 px-3.5 py-2 uppercase tracking-[0.16em] text-bone backdrop-blur-sm transition-colors duration-300 hover:border-acid hover:bg-acid hover:text-ink"
      >
        <span
          aria-hidden="true"
          className="size-1.5 animate-pulse-dot rounded-full bg-acid transition-colors group-hover:bg-ink"
        />
        Send a request
      </button>

      <p aria-hidden="true" className="mt-2.5 min-h-[1.6em] max-w-[min(23rem,72vw)]">
        {trace ? (
          <span key={trace.id} className="inline-block rounded-md bg-ink/80 px-2 py-1">
            {trace.done ? (
              <>
                <span className="text-acid">&larr; {trace.request.status}</span> &middot;{' '}
                <span className="text-bone">{trace.request.body}</span>
              </>
            ) : (
              <>
                <span className="text-acid">$</span>{' '}
                <span className="text-bone">
                  {trace.request.method} {trace.request.path}
                </span>{' '}
                &rarr; {current?.label.toLowerCase()}
              </>
            )}
          </span>
        ) : (
          <span className="hidden md:inline">
            {fine ? 'or click a layer · drag to rotate' : 'or tap the stack'}
          </span>
        )}
      </p>
      <p className="sr-only" aria-live="polite">
        {trace?.done ? `${trace.request.status}: ${trace.request.body}` : ''}
      </p>
    </div>
  )
}

export function Hero({ ready }: { ready: boolean }) {
  const root = useRef<HTMLElement>(null)
  const pin = useRef<HTMLDivElement>(null)
  const fitBox = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const longLine = useRef<HTMLSpanElement>(null)
  const glow = useRef<HTMLDivElement>(null)
  const intro = useRef<gsap.core.Timeline | null>(null)
  const [reduced] = useState(prefersReducedMotion)
  const [fine] = useState(hasFinePointer)
  const [sceneReady, setSceneReady] = useState(false)
  // The pinned scroll scene (exploded view) is a motion effect.
  const scene = !reduced

  useFitText(fitBox, heading, longLine)

  // Pin from the moment the hero's bottom meets the viewport's bottom, so a
  // hero taller than the screen is never cropped while it is held in place.
  useLayoutEffect(() => {
    const el = pin.current
    if (!el || !scene) return
    const place = () => {
      el.style.top = `${Math.min(0, window.innerHeight - el.offsetHeight)}px`
    }
    place()
    const ro = new ResizeObserver(place)
    ro.observe(el)
    window.addEventListener('resize', place)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', place)
    }
  }, [scene])

  useGSAP(
    () => {
      if (reduced) {
        stage.intro = 0
        stage.explode = 0
        return
      }
      stage.intro = 1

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

      // Scroll scene — the hero holds while the type steps aside and the
      // model pulls apart into a labelled exploded view. Fully reversible.
      const scroll = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: '[data-hero-spacer]',
          start: 'top bottom',
          end: 'bottom bottom',
          scrub: 0.8,
          invalidateOnRefresh: true,
        },
      })
      scroll
        .to(
          '[data-hero-content]',
          { y: () => -window.innerHeight * 0.1, autoAlpha: 0, duration: 0.3, ease: 'power1.in' },
          0,
        )
        .to(stage, { explode: 1, duration: 0.65, ease: 'power2.inOut' }, 0.05)
        .fromTo(
          '[data-hero-caption]',
          { autoAlpha: 0, y: 48 },
          { autoAlpha: 1, y: 0, duration: 0.25, ease: 'power2.out' },
          0.45,
        )
        .to({}, { duration: 0.3 }, 0.7)

      return () => {
        stage.explode = 0
      }
    },
    { scope: root },
  )

  useEffect(() => {
    if (ready) intro.current?.play()
  }, [ready])

  // Opening camera move, once the page is revealed and the scene is drawing.
  useEffect(() => {
    if (!ready || !sceneReady || reduced) return
    const tween = gsap.to(stage, { intro: 0, duration: 3.2, ease: 'expo.inOut', delay: 0.1 })
    return () => {
      tween.kill()
    }
  }, [ready, sceneReady, reduced])

  // Ambient light that trails the pointer.
  useEffect(() => {
    const el = glow.current
    const section = root.current
    if (!el || !section || reduced || !fine) return
    const xTo = gsap.quickTo(el, 'x', { duration: 1.4, ease: 'power3.out' })
    const yTo = gsap.quickTo(el, 'y', { duration: 1.4, ease: 'power3.out' })
    const onMove = (e: PointerEvent) => {
      const r = el.parentElement!.getBoundingClientRect()
      xTo(e.clientX - r.left - r.width / 2)
      yTo(e.clientY - r.top - r.height / 2)
    }
    section.addEventListener('pointermove', onMove, { passive: true })
    return () => section.removeEventListener('pointermove', onMove)
  }, [reduced, fine])

  // The name leans away from the pointer: nearby letters lift and take the accent.
  useEffect(() => {
    const section = root.current
    const title = heading.current
    if (!section || !title || !ready || reduced || !fine) return
    const chars = Array.from(title.querySelectorAll<HTMLElement>('[data-split-unit]'))
    const tint = gsap.utils.interpolate('#ecebe4', '#c8ff2e')
    const baseColor = chars.map((c) => getComputedStyle(c).color)
    let frame = 0
    let point: { x: number; y: number } | null = null

    const apply = () => {
      frame = 0
      const radius = Math.max(140, title.offsetHeight * 0.55)
      chars.forEach((char, i) => {
        let force = 0
        if (point) {
          const r = char.getBoundingClientRect()
          const d = Math.hypot(point.x - (r.left + r.width / 2), point.y - (r.top + r.height / 2))
          force = Math.max(0, 1 - d / radius) ** 2
        }
        gsap.to(char, {
          y: -force * title.offsetHeight * 0.09,
          color: force > 0.02 ? tint(force) : baseColor[i],
          duration: force ? 0.35 : 0.9,
          ease: force ? 'power3.out' : 'elastic.out(1, 0.5)',
          overwrite: 'auto',
        })
      })
    }
    const onMove = (e: PointerEvent) => {
      point = { x: e.clientX, y: e.clientY }
      if (!frame) frame = requestAnimationFrame(apply)
    }
    const onLeave = () => {
      point = null
      if (!frame) frame = requestAnimationFrame(apply)
    }
    section.addEventListener('pointermove', onMove, { passive: true })
    section.addEventListener('pointerleave', onLeave)
    return () => {
      cancelAnimationFrame(frame)
      section.removeEventListener('pointermove', onMove)
      section.removeEventListener('pointerleave', onLeave)
      gsap.set(chars, { clearProps: 'y,color' })
    }
  }, [ready, reduced, fine])

  return (
    <section ref={root} id="top" aria-labelledby="hero-title" className="relative">
      <div
        ref={pin}
        className={cn('flex min-h-svh flex-col overflow-hidden', scene && 'sticky top-0')}
      >
        {/* Stage: ambient light + WebGL + labels that track the model */}
        <div className="absolute inset-0" aria-hidden="true">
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
          <div className="pointer-events-none absolute inset-0 z-[15]">
            {stackLayers.map((layer, i) => (
              <div
                key={layer.id}
                data-stack-label={i}
                data-side="left"
                className="group absolute left-0 top-0 opacity-0"
              >
                <div className="flex items-center gap-2.5 group-data-[side=right]:flex-row-reverse">
                  <div className="rounded-md bg-ink/75 px-2.5 py-1.5 text-right ring-acid transition-shadow duration-300 group-data-[side=right]:text-left group-data-[active=true]:ring-1">
                    <p className="font-mono text-[0.5625rem] uppercase tracking-[0.18em] text-acid md:text-[0.625rem]">
                      0{i + 1} &middot; {layer.label}
                    </p>
                    <p className="mt-0.5 whitespace-nowrap font-mono text-[0.5625rem] tracking-[0.04em] text-bone/75 md:text-[0.625rem]">
                      {layer.tech}
                    </p>
                  </div>
                  <span className="h-px w-8 bg-acid/70 md:w-10" />
                </div>
              </div>
            ))}
          </div>
          <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink to-transparent" />
        </div>

        {/* Request console — stays put through the exploded view */}
        <div className="pointer-events-none absolute inset-x-0 top-[10.5rem] z-20 md:top-[10.25rem]">
          <div className="shell flex justify-end">
            <div className="pointer-events-auto" data-hero-fade>
              <RequestConsole fine={fine} />
            </div>
          </div>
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

          <div className="mt-auto max-w-[34rem] pt-[38svh] lg:pt-10">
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

        {/* Exploded-view caption, revealed by the scroll scene */}
        {scene ? (
          <div data-hero-caption className="pointer-events-none invisible absolute inset-x-0 bottom-0 z-10">
            <div className="shell pb-8 md:pb-12">
              <p className="eyebrow text-acid">Fig. 00 &mdash; Exploded view</p>
              <p className="display mt-4 text-[clamp(2.5rem,5.4vw,6rem)]">
                Every layer,
                <br />
                <span className="serif-accent text-acid">end to end.</span>
              </p>
              <p className="mt-5 max-w-xs text-sm leading-relaxed text-ash">
                Interface, API, real-time services and data &mdash; the layers I build across, from the
                first pixel to the last query.
              </p>
            </div>
          </div>
        ) : null}
      </div>

      {/* Scroll distance for the pinned scene */}
      {scene ? <div data-hero-spacer aria-hidden="true" className="h-[120svh]" /> : null}
    </section>
  )
}
