import type { CSSProperties, ReactNode } from 'react'
import { ArrowLeftRight, AudioLines, Banknote, CalendarDays, Check, Image, Play } from 'lucide-react'
import type { ProjectId } from '@/data/site'

/*
 * Animated concept diagrams for each case study.
 * They illustrate what was built using only facts from the project
 * descriptions — they are deliberately schematic, not product screenshots.
 */

const delay = (s: number): CSSProperties => ({ animationDelay: `${s}s` })

function Label({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={`font-mono text-[0.5625rem] uppercase tracking-[0.18em] text-ash ${className ?? ''}`}>
      {children}
    </p>
  )
}

function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={`min-h-0 min-w-0 rounded-xl border border-bone/10 bg-ink/60 p-3 sm:p-4 ${className ?? ''}`}>{children}</div>
  )
}

/* ── 01 Falcon.ai — product cycle, live events, evidence trail ─────────── */
function FalconPreview() {
  const stages = ['Design', 'Research', 'Validation']
  const bars = Array.from({ length: 28 }, (_, i) => 0.25 + ((i * 37) % 17) / 22)
  return (
    <div className="grid h-full grid-rows-[minmax(0,1.1fr)_minmax(0,1fr)] gap-3">
      <Panel className="relative flex flex-col">
        <Label>Product cycle</Label>
        <div className="relative flex flex-1 items-center justify-between px-[4%]">
          <svg
            className="absolute inset-x-[10%] top-1/2 h-10 w-[80%] -translate-y-1/2 overflow-visible"
            viewBox="0 0 400 40"
            preserveAspectRatio="none"
            fill="none"
          >
            <path
              d="M0 20 H400"
              stroke="#c8ff2e"
              strokeWidth="1.5"
              strokeDasharray="6 10"
              vectorEffect="non-scaling-stroke"
              className="animate-[dash-flow_1.6s_linear_infinite]"
            />
          </svg>
          {stages.map((stage, i) => (
            <div key={stage} className="relative flex flex-col items-center gap-2">
              <span
                className="flex size-[clamp(2.5rem,6vw,4rem)] animate-[drift_5s_ease-in-out_infinite] items-center justify-center rounded-full border border-acid bg-coal font-mono text-[0.625rem] text-acid"
                style={delay(i * 0.5)}
              >
                0{i + 1}
              </span>
              <Label className="!text-bone">{stage}</Label>
            </div>
          ))}
        </div>
      </Panel>

      <div className="grid min-h-0 grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-3">
        <Panel className="flex flex-col">
          <div className="flex items-center justify-between">
            <Label>Behavior events</Label>
            <span className="flex items-center gap-1.5 font-mono text-[0.5625rem] uppercase tracking-[0.18em] text-acid">
              <span className="size-1.5 animate-[blink_1.2s_ease-in-out_infinite] rounded-full bg-acid" />
              Live
            </span>
          </div>
          <div className="mt-3 flex flex-1 items-end gap-[3px]">
            {bars.map((h, i) => (
              <span
                key={i}
                className="flex-1 origin-bottom animate-[bar-rise_2.4s_ease-in-out_infinite] rounded-[1px] bg-bone/70"
                style={{
                  height: '100%',
                  ...delay(-(i * 0.17)),
                  ['--from' as string]: h * 0.35,
                  ['--to' as string]: h,
                }}
              />
            ))}
          </div>
        </Panel>
        <Panel className="flex flex-col">
          <Label>Evidence trail</Label>
          <ul className="mt-3 flex flex-1 flex-col justify-between">
            {[0.9, 0.7, 0.8].map((w, i) => (
              <li key={i} className="flex items-center gap-2.5">
                <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-acid text-ink">
                  <Check size={10} strokeWidth={3} />
                </span>
                <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-bone/10">
                  <span
                    className="absolute inset-y-0 left-0 rounded-full bg-bone/45"
                    style={{ width: `${w * 100}%` }}
                  />
                  <span
                    className="absolute inset-y-0 w-1/4 animate-[scan_3s_linear_infinite] bg-gradient-to-r from-transparent via-acid/70 to-transparent"
                    style={delay(i * 0.6)}
                  />
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  )
}

/* ── 02 Edenred — modules, code splitting, design system ───────────────── */
function EdenredPreview() {
  const modules = [
    { label: 'Payroll management', Icon: Banknote },
    { label: 'Money transfers', Icon: ArrowLeftRight },
    { label: 'Leave management', Icon: CalendarDays },
  ]
  const chunks = [1.6, 1, 1.3, 0.8, 1.1]
  return (
    <div className="grid h-full grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] gap-3">
      <Panel className="flex flex-col">
        <Label>Modules</Label>
        <ul className="mt-3 flex flex-1 flex-col justify-between gap-2">
          {modules.map(({ label, Icon }, i) => (
            <li
              key={label}
              className="flex min-w-0 flex-1 animate-[drift_6s_ease-in-out_infinite] items-center gap-2 rounded-lg border border-bone/10 bg-char px-2 sm:gap-3 sm:px-3"
              style={{ ...delay(i * 0.7), marginLeft: `${i * 5}%` }}
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-acid text-ink">
                <Icon size={14} />
              </span>
              <span className="font-mono text-[0.5625rem] uppercase leading-tight tracking-[0.1em] text-bone sm:text-[0.625rem]">
                {label}
              </span>
            </li>
          ))}
        </ul>
      </Panel>

      <div className="grid min-h-0 grid-rows-[minmax(0,1.2fr)_minmax(0,1fr)] gap-3">
        <Panel className="flex flex-col">
          <Label>Code splitting</Label>
          <div className="mt-3 flex flex-1 flex-col justify-between">
            <div className="h-2.5 rounded-sm border border-dashed border-bone/30" />
            <div className="flex gap-1.5">
              {chunks.map((flex, i) => (
                <span key={i} className="h-2.5 overflow-hidden rounded-sm bg-bone/10" style={{ flex }}>
                  <span
                    className="block h-full origin-left animate-[chunk-load_4s_var(--ease-expo)_infinite] bg-acid"
                    style={delay(i * 0.28)}
                  />
                </span>
              ))}
            </div>
            <div className="flex justify-between">
              <Label>One bundle</Label>
              <Label className="!text-bone">Loaded on demand</Label>
            </div>
          </div>
        </Panel>
        <Panel className="flex flex-col">
          <Label>Design system</Label>
          <div className="mt-3 flex flex-1 items-center justify-between gap-2">
            <span className="size-7 rounded-full bg-acid" />
            <span className="size-7 rounded-md bg-bone" />
            <span className="size-7 rounded-md border border-bone/40" />
            <span className="h-7 flex-1 rounded-full border border-bone/40" />
            <span className="display text-2xl normal-case">Aa</span>
          </div>
        </Panel>
      </div>
    </div>
  )
}

/* ── 03 Jio Tesseract — media library, real-time dashboard ─────────────── */
function Cube() {
  const face = 'absolute inset-0 border border-acid/80 bg-acid/5'
  return (
    <span className="block size-7 [perspective:300px]">
      <span className="relative block size-full animate-[cube-turn_9s_linear_infinite] [transform-style:preserve-3d] [transform:rotateX(-24deg)]">
        <span className={`${face} [transform:translateZ(14px)]`} />
        <span className={`${face} [transform:rotateY(90deg)_translateZ(14px)]`} />
        <span className={`${face} [transform:rotateY(180deg)_translateZ(14px)]`} />
        <span className={`${face} [transform:rotateY(-90deg)_translateZ(14px)]`} />
        <span className={`${face} [transform:rotateX(90deg)_translateZ(14px)]`} />
        <span className={`${face} [transform:rotateX(-90deg)_translateZ(14px)]`} />
      </span>
    </span>
  )
}

function TesseractPreview() {
  const media: { label: string; node: ReactNode }[] = [
    { label: 'Image', node: <Image size={22} strokeWidth={1.5} /> },
    { label: 'Audio', node: <AudioLines size={22} strokeWidth={1.5} /> },
    { label: 'Video', node: <Play size={22} strokeWidth={1.5} /> },
    { label: 'GLB', node: <Cube /> },
  ]
  const bars = [0.5, 0.8, 0.6, 0.95, 0.7, 0.85, 0.55]
  return (
    <div className="grid h-full grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] gap-3">
      <Panel className="flex flex-col">
        <Label>Shared media library</Label>
        <ul className="mt-3 grid flex-1 grid-cols-2 gap-2">
          {media.map((m, i) => (
            <li
              key={m.label}
              className="flex animate-[drift_6s_ease-in-out_infinite] flex-col items-center justify-center gap-2 rounded-lg border border-bone/10 bg-char text-bone"
              style={delay(i * 0.5)}
            >
              {m.node}
              <Label>{m.label}</Label>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel className="flex flex-col">
        <div className="flex items-center justify-between">
          <Label>Analytics dashboard</Label>
          <span className="flex items-center gap-1.5 font-mono text-[0.5625rem] uppercase tracking-[0.18em] text-acid">
            <span className="size-1.5 animate-[blink_1.2s_ease-in-out_infinite] rounded-full bg-acid" />
            WebSocket
          </span>
        </div>
        <svg viewBox="0 0 300 90" className="mt-3 w-full flex-1" preserveAspectRatio="none" fill="none">
          {[22, 45, 68].map((y) => (
            <path key={y} d={`M0 ${y} H300`} stroke="rgb(236 235 228 / 0.08)" vectorEffect="non-scaling-stroke" />
          ))}
          <path
            d="M0 70 C25 66 35 40 60 44 S95 72 120 56 S160 18 185 30 S225 62 250 40 S285 14 300 20"
            stroke="#c8ff2e"
            strokeWidth="2"
            strokeDasharray="8 8"
            vectorEffect="non-scaling-stroke"
            className="animate-[dash-flow_2.2s_linear_infinite]"
          />
        </svg>
        <div className="mt-3 flex h-[26%] items-end gap-1.5">
          {bars.map((h, i) => (
            <span
              key={i}
              className="h-full flex-1 origin-bottom animate-[bar-rise_3s_ease-in-out_infinite] rounded-[2px] bg-bone/60"
              style={{ ...delay(-(i * 0.4)), ['--from' as string]: h * 0.5, ['--to' as string]: h }}
            />
          ))}
        </div>
      </Panel>
    </div>
  )
}

const PREVIEWS: Record<ProjectId, () => React.JSX.Element> = {
  falcon: FalconPreview,
  edenred: EdenredPreview,
  tesseract: TesseractPreview,
}

export function ProjectPreview({ id, figure }: { id: ProjectId; figure: string }) {
  const Preview = PREVIEWS[id]
  return (
    <figure
      className="relative overflow-hidden rounded-2xl border border-line bg-char"
      style={{
        backgroundImage: 'radial-gradient(rgb(236 235 228 / 0.07) 1px, transparent 1px)',
        backgroundSize: '18px 18px',
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-1/4 -top-1/2 size-[70%] rounded-full bg-acid/10 blur-3xl"
      />
      <div aria-hidden="true" className="relative aspect-square p-3 sm:aspect-[16/10] sm:p-5">
        <Preview />
      </div>
      <figcaption className="relative flex justify-between gap-4 border-t border-line px-5 py-3 font-mono text-[0.5625rem] uppercase tracking-[0.18em] text-ash">
        <span>Fig. {figure}</span>
        <span className="text-right">Concept diagram &mdash; not a product screenshot</span>
      </figcaption>
    </figure>
  )
}
