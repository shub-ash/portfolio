import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowUp, Copy, CornerDownLeft, Download, ExternalLink, Hash, Mail, Search } from 'lucide-react'
import { navLinks, profile } from '@/data/site'
import { cn } from '@/lib/env'
import { scrollToTarget } from '@/providers/SmoothScroll'

export const PALETTE_EVENT = 'palette:open'
export const openPalette = () => window.dispatchEvent(new Event(PALETTE_EVENT))

type Command = {
  id: string
  label: string
  group: 'Go to' | 'Actions' | 'Elsewhere'
  icon: typeof Hash
  /** Return a string to show it as a confirmation before closing. */
  run: () => string | void
}

const commands: Command[] = [
  ...navLinks.map<Command>((link) => ({
    id: `go-${link.id}`,
    label: link.label,
    group: 'Go to',
    icon: Hash,
    run: () => scrollToTarget(`#${link.id}`),
  })),
  { id: 'top', label: 'Back to top', group: 'Go to', icon: ArrowUp, run: () => scrollToTarget(0) },
  {
    id: 'resume',
    label: 'Download résumé',
    group: 'Actions',
    icon: Download,
    run: () => {
      const a = document.createElement('a')
      a.href = profile.resumeUrl
      a.download = ''
      a.click()
    },
  },
  {
    id: 'copy-email',
    label: 'Copy email address',
    group: 'Actions',
    icon: Copy,
    run: () => {
      void navigator.clipboard?.writeText(profile.email)
      return 'Email copied'
    },
  },
  {
    id: 'email',
    label: 'Write an email',
    group: 'Actions',
    icon: Mail,
    run: () => {
      window.location.href = `mailto:${profile.email}`
    },
  },
  {
    id: 'linkedin',
    label: 'Open LinkedIn',
    group: 'Elsewhere',
    icon: ExternalLink,
    run: () => void window.open(profile.linkedin, '_blank', 'noopener,noreferrer'),
  },
  {
    id: 'github',
    label: 'Open GitHub',
    group: 'Elsewhere',
    icon: ExternalLink,
    run: () => void window.open(profile.github, '_blank', 'noopener,noreferrer'),
  },
]

/** ⌘K / Ctrl+K command menu: jump to a section or run a quick action. */
export function CommandPalette() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const [notice, setNotice] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? commands.filter((c) => `${c.label} ${c.group}`.toLowerCase().includes(q)) : commands
  }, [query])

  useEffect(() => {
    const show = () => {
      returnFocus.current = document.activeElement as HTMLElement | null
      setQuery('')
      setIndex(0)
      setNotice(null)
      setOpen(true)
    }
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen((v) => {
          if (!v) show()
          return !v
        })
      }
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener(PALETTE_EVENT, show)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener(PALETTE_EVENT, show)
    }
  }, [])

  useEffect(() => {
    if (open) input.current?.focus()
    else returnFocus.current?.focus?.({ preventScroll: true })
  }, [open])

  useEffect(() => {
    document.getElementById(`cmd-${results[index]?.id}`)?.scrollIntoView({ block: 'nearest' })
  }, [index, results])

  const run = (cmd: Command | undefined) => {
    if (!cmd) return
    const message = cmd.run()
    if (message) {
      setNotice(message)
      window.setTimeout(() => setOpen(false), 900)
    } else {
      setOpen(false)
    }
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setIndex((i) => (i + 1) % Math.max(1, results.length))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setIndex((i) => (i - 1 + results.length) % Math.max(1, results.length))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      run(results[index])
    } else if (e.key === 'Escape') {
      e.preventDefault()
      setOpen(false)
    } else if (e.key === 'Tab') {
      e.preventDefault() // focus stays in the field; arrows move the selection
    }
  }

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-[90] flex items-start justify-center px-4 pt-[14vh]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          data-lenis-prevent
        >
          <div className="absolute inset-0 bg-ink/70 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Command menu"
            onKeyDown={onKeyDown}
            initial={{ y: 24, scale: 0.97 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: 12, scale: 0.98 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-bone/15 bg-coal shadow-[0_40px_120px_-20px_rgb(0_0_0/0.9)]"
          >
            <div className="flex items-center gap-3 border-b border-line px-5">
              <Search size={16} aria-hidden="true" className="shrink-0 text-ash" />
              <input
                ref={input}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setIndex(0)
                }}
                role="combobox"
                aria-expanded="true"
                aria-controls="cmd-list"
                aria-activedescendant={results[index] ? `cmd-${results[index].id}` : undefined}
                aria-label="Search sections and actions"
                placeholder="Jump to a section or run an action…"
                autoComplete="off"
                spellCheck={false}
                className="h-14 w-full bg-transparent text-base text-bone outline-none placeholder:text-ash/60"
              />
              <kbd className="shrink-0 rounded border border-bone/15 px-1.5 py-0.5 font-mono text-[0.625rem] text-ash">
                ESC
              </kbd>
            </div>

            <ul id="cmd-list" role="listbox" aria-label="Commands" className="max-h-[46vh] overflow-y-auto p-2">
              {results.length === 0 ? (
                <li className="px-4 py-8 text-center text-sm text-ash">Nothing matches &ldquo;{query}&rdquo;.</li>
              ) : (
                results.map((cmd, i) => {
                  const Icon = cmd.icon
                  const active = i === index
                  const heading = i === 0 || results[i - 1].group !== cmd.group
                  return (
                    <li key={cmd.id} role="presentation">
                      {heading ? <p className="eyebrow px-3 pb-1.5 pt-3 text-[0.625rem]">{cmd.group}</p> : null}
                      <div
                        id={`cmd-${cmd.id}`}
                        role="option"
                        aria-selected={active}
                        onPointerMove={() => setIndex(i)}
                        onClick={() => run(cmd)}
                        className={cn(
                          'flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors duration-150',
                          active ? 'bg-acid text-ink' : 'text-bone',
                        )}
                      >
                        <Icon size={15} aria-hidden="true" className={active ? 'text-ink' : 'text-ash'} />
                        <span className="flex-1">{cmd.label}</span>
                        {active ? <CornerDownLeft size={14} aria-hidden="true" /> : null}
                      </div>
                    </li>
                  )
                })
              )}
            </ul>

            <p
              className="flex items-center justify-between border-t border-line px-5 py-3 font-mono text-[0.625rem] uppercase tracking-[0.14em] text-ash"
              aria-live="polite"
            >
              {notice ? <span className="text-acid">{notice}</span> : <span>↑↓ to move · ↵ to select</span>}
              <span aria-hidden="true">{profile.name}</span>
            </p>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
