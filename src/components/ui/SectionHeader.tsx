import type { ReactNode } from 'react'

/** Shared section intro: mono index + label on the left, oversized heading. */
export function SectionHeader({
  index,
  label,
  children,
  id,
  className,
}: {
  index: string
  label: string
  children: ReactNode
  id: string
  className?: string
}) {
  return (
    <header className={`grid gap-6 md:grid-cols-12 md:gap-8 ${className ?? ''}`}>
      <p className="eyebrow flex items-center gap-3 md:col-span-3 md:pt-3" data-reveal>
        <span className="text-acid">{index}</span>
        <span className="h-px w-8 bg-line" aria-hidden="true" />
        {label}
      </p>
      <h2
        id={id}
        className="display text-[clamp(2.75rem,8.5vw,9rem)] md:col-span-9"
        data-split-reveal
      >
        {children}
      </h2>
    </header>
  )
}
