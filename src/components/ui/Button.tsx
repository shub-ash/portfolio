import type { AnchorHTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/env'

type Props = AnchorHTMLAttributes<HTMLAnchorElement> & {
  variant?: 'solid' | 'outline'
  icon?: ReactNode
  children: ReactNode
}

/** Pill link-button with a rising fill on hover. */
export function Button({ variant = 'solid', icon, children, className, ...rest }: Props) {
  const solid = variant === 'solid'
  return (
    <a
      {...rest}
      className={cn(
        'group relative inline-flex items-center gap-3 overflow-hidden rounded-full px-6 py-4 font-mono text-[0.6875rem] font-medium uppercase tracking-[0.16em] transition-colors duration-500',
        solid
          ? 'bg-acid text-ink'
          : 'border border-bone/25 text-bone hover:border-bone hover:text-ink focus-visible:text-ink',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="absolute inset-0 origin-bottom scale-y-0 rounded-full bg-bone transition-transform duration-500 ease-expo group-hover:scale-y-100 group-focus-visible:scale-y-100"
      />
      <span className="relative">{children}</span>
      {icon ? (
        <span className="relative transition-transform duration-500 ease-expo group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
          {icon}
        </span>
      ) : null}
    </a>
  )
}
