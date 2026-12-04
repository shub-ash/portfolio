import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ScrollTrigger, useGSAP } from '@/lib/gsap'
import { cn, hasFinePointer, prefersReducedMotion } from '@/lib/env'
import type { Project, ProjectId } from '@/data/site'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { ProjectPreview } from './Previews'

const ProjectScene = lazy(() => import('@/components/three/ProjectScene'))

/** What each scene shows as it assembles — every step is from the case study. */
const LEGEND: Record<ProjectId, { at: number; label: string }[]> = {
  falcon: [
    { at: 0, label: 'Requirements' },
    { at: 0.3, label: 'Prototypes' },
    { at: 0.55, label: 'Live events' },
    { at: 0.8, label: 'Decisions + evidence' },
  ],
  edenred: [
    { at: 0, label: 'One bundle' },
    { at: 0.35, label: 'Payroll · Transfers · Leave' },
    { at: 0.75, label: 'Shared design system' },
  ],
  tesseract: [
    { at: 0, label: 'Image · Audio · Video · GLB' },
    { at: 0.45, label: 'Shared media library' },
    { at: 0.75, label: 'Real-time analytics' },
  ],
}

const frameStyle = {
  backgroundImage: 'radial-gradient(rgb(236 235 228 / 0.07) 1px, transparent 1px)',
  backgroundSize: '18px 18px',
}

function SceneFigure({ project }: { project: Project }) {
  const el = useRef<HTMLElement>(null)
  const progress = useRef(0)
  const spin = useRef({ angle: 0, velocity: 0 })
  const [near, setNear] = useState(false)
  const [visible, setVisible] = useState(false)
  const [ready, setReady] = useState(false)
  const [step, setStep] = useState(0)
  const [fine] = useState(hasFinePointer)
  const legend = LEGEND[project.id]

  // WebGL is mounted only near the viewport and renders only while visible.
  useEffect(() => {
    const node = el.current
    if (!node) return
    const nearby = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: '40% 0px' })
    const onScreen = new IntersectionObserver(([e]) => setVisible(e.isIntersecting))
    nearby.observe(node)
    onScreen.observe(node)
    return () => {
      nearby.disconnect()
      onScreen.disconnect()
    }
  }, [])

  // Scroll drives the scene from scattered (0) to assembled (1), both ways.
  useGSAP(
    () => {
      const node = el.current
      if (!node) return
      const update = (p: number) => {
        progress.current = p
        let s = 0
        legend.forEach((item, i) => {
          if (p >= item.at) s = i
        })
        setStep(s)
      }
      ScrollTrigger.create({
        trigger: node,
        start: 'top 85%',
        end: 'center 40%',
        onUpdate: (self) => update(self.progress),
        onRefresh: (self) => update(self.progress),
      })
    },
    { scope: el },
  )

  // Mouse drag turns the scene; it glides on after release.
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return
    let last = e.clientX
    const move = (ev: PointerEvent) => {
      spin.current.velocity += (ev.clientX - last) * 0.0025
      last = ev.clientX
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  return (
    <figure
      ref={el}
      onPointerDown={onPointerDown}
      data-cursor={fine ? 'Drag' : undefined}
      className="relative select-none overflow-hidden rounded-2xl border border-line bg-char"
      style={frameStyle}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-1/4 -top-1/2 size-[70%] rounded-full bg-acid/10 blur-3xl"
      />
      <div className="relative aspect-square sm:aspect-[16/10]">
        <div
          aria-hidden="true"
          className={cn('absolute inset-0 transition-opacity duration-1000', ready ? 'opacity-100' : 'opacity-0')}
        >
          {near ? (
            <Suspense fallback={null}>
              <ProjectScene
                id={project.id}
                progress={progress}
                spin={spin}
                active={visible}
                onReady={() => setReady(true)}
              />
            </Suspense>
          ) : null}
        </div>

        <ol
          aria-label="What this scene shows"
          className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap gap-1.5 sm:inset-x-5 sm:top-5"
        >
          {legend.map((item, i) => (
            <li
              key={item.label}
              aria-current={i === step ? 'step' : undefined}
              className={cn(
                'rounded-full border px-2.5 py-1 font-mono text-[0.5625rem] uppercase tracking-[0.14em] transition-colors duration-500',
                i === step
                  ? 'border-acid bg-acid text-ink'
                  : i < step
                    ? 'border-acid/40 bg-ink/50 text-acid'
                    : 'border-bone/15 bg-ink/50 text-ash',
              )}
            >
              {item.label}
            </li>
          ))}
        </ol>
        {fine ? (
          <p
            aria-hidden="true"
            className="pointer-events-none absolute bottom-4 right-5 font-mono text-[0.5625rem] uppercase tracking-[0.18em] text-ash"
          >
            Drag to rotate
          </p>
        ) : null}
      </div>
      <figcaption className="relative flex justify-between gap-4 border-t border-line px-5 py-3 font-mono text-[0.5625rem] uppercase tracking-[0.18em] text-ash">
        <span>Fig. {project.index}</span>
        <span className="text-right">Concept scene &mdash; not a product screenshot</span>
      </figcaption>
    </figure>
  )
}

/**
 * A case study's figure: a scroll-driven 3D concept scene, or the animated
 * 2D diagram when motion is reduced or WebGL is unavailable.
 */
export function ProjectFigure({ project }: { project: Project }) {
  const [reduced] = useState(prefersReducedMotion)
  const fallback = <ProjectPreview id={project.id} figure={project.index} />
  if (reduced) return fallback
  return (
    <ErrorBoundary fallback={fallback}>
      <SceneFigure project={project} />
    </ErrorBoundary>
  )
}
