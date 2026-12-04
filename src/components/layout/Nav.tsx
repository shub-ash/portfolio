import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'motion/react'
import { ArrowUpRight, Command, Menu, X } from 'lucide-react'
import { navLinks, profile } from '@/data/site'
import { openPalette } from '@/components/ui/CommandPalette'
import { Magnetic } from '@/components/ui/Magnetic'
import { cn } from '@/lib/env'

const EASE = [0.16, 1, 0.3, 1] as const

export function Nav({ visible }: { visible: boolean }) {
  const { scrollY, scrollYProgress } = useScroll()
  const [hidden, setHidden] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState<string | null>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  useMotionValueEvent(scrollY, 'change', (y) => {
    const prev = scrollY.getPrevious() ?? 0
    setHidden(y > 240 && y > prev)
    setScrolled(y > 40)
  })

  // Highlight the section currently crossing the middle of the viewport.
  useEffect(() => {
    const sections = navLinks
      .map((l) => document.getElementById(l.id))
      .filter((el): el is HTMLElement => !!el)
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id)
        })
      },
      { rootMargin: '-45% 0px -50% 0px' },
    )
    sections.forEach((s) => io.observe(s))
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!open) return
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      toggleRef.current?.focus()
    }
  }, [open])

  return (
    <>
      <motion.header
        initial={{ y: '-110%' }}
        animate={{ y: !visible || (hidden && !open) ? '-110%' : '0%' }}
        transition={{ duration: 0.7, ease: EASE }}
        className="fixed inset-x-0 top-0 z-50"
      >
        <div
          className={cn(
            'transition-colors duration-500',
            scrolled ? 'bg-ink/80 backdrop-blur-md' : 'bg-transparent',
          )}
        >
          <nav aria-label="Primary" className="shell flex h-16 items-center justify-between md:h-20">
            <a
              href="#top"
              className="group flex items-center gap-2.5 font-mono text-xs uppercase tracking-[0.16em]"
              aria-label={`${profile.name} — back to top`}
            >
              <span className="size-2 rounded-full bg-acid transition-transform duration-500 ease-expo group-hover:scale-150" />
              <span>
                Shubash<span className="text-ash"> R.</span>
              </span>
            </a>

            <ul className="hidden items-center gap-8 lg:flex">
              {navLinks.map((link, i) => (
                <li key={link.id}>
                  <a
                    href={`#${link.id}`}
                    aria-current={active === link.id ? 'true' : undefined}
                    className={cn(
                      'group flex items-baseline gap-1.5 font-mono text-[0.6875rem] uppercase tracking-[0.16em] transition-colors duration-300',
                      active === link.id ? 'text-bone' : 'text-ash hover:text-bone',
                    )}
                  >
                    <span
                      className={cn(
                        'text-[0.5625rem] transition-colors',
                        active === link.id ? 'text-acid' : 'text-ash/60',
                      )}
                    >
                      0{i + 1}
                    </span>
                    <span className="link-underline">{link.label}</span>
                  </a>
                </li>
              ))}
            </ul>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={openPalette}
                aria-label="Open command menu"
                aria-keyshortcuts="Meta+K Control+K"
                className="hidden items-center gap-1.5 rounded-full border border-bone/20 px-3.5 py-2.5 font-mono text-[0.6875rem] uppercase tracking-[0.16em] text-ash transition-colors duration-300 hover:border-bone hover:text-bone md:flex"
              >
                <Command size={12} aria-hidden="true" />K
              </button>
              <Magnetic className="hidden sm:inline-block">
                <a
                  href="#contact"
                  className="group flex items-center gap-2 rounded-full border border-bone/20 px-4 py-2.5 font-mono text-[0.6875rem] uppercase tracking-[0.16em] transition-colors duration-500 hover:border-acid hover:bg-acid hover:text-ink"
                >
                  Let&rsquo;s talk
                  <ArrowUpRight
                    size={14}
                    aria-hidden="true"
                    className="transition-transform duration-500 ease-expo group-hover:rotate-45"
                  />
                </a>
              </Magnetic>
              <button
                ref={toggleRef}
                type="button"
                onClick={() => setOpen(true)}
                aria-expanded={open}
                aria-controls="mobile-menu"
                aria-label="Open menu"
                className="flex size-11 items-center justify-center rounded-full border border-bone/20 lg:hidden"
              >
                <Menu size={18} aria-hidden="true" />
              </button>
            </div>
          </nav>
        </div>
        <motion.div
          aria-hidden="true"
          className="h-px origin-left bg-acid"
          style={{ scaleX: scrollYProgress }}
        />
      </motion.header>

      <AnimatePresence>
        {open ? (
          <motion.div
            id="mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            data-lenis-prevent
            className="fixed inset-0 z-[60] flex flex-col bg-ink lg:hidden"
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}
          >
            <div className="shell flex h-16 items-center justify-between md:h-20">
              <span className="eyebrow">Menu</span>
              <button
                ref={closeRef}
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close menu"
                className="flex size-11 items-center justify-center rounded-full border border-bone/20"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <ul className="shell flex flex-1 flex-col justify-center gap-1 overflow-y-auto">
              {navLinks.map((link, i) => (
                <li key={link.id} className="overflow-hidden">
                  <motion.a
                    href={`#${link.id}`}
                    onClick={() => setOpen(false)}
                    className="display flex items-baseline gap-4 py-1.5 text-[clamp(2.75rem,13vw,5.5rem)]"
                    initial={{ y: '110%' }}
                    animate={{ y: '0%' }}
                    transition={{ duration: 0.8, ease: EASE, delay: 0.2 + i * 0.05 }}
                  >
                    <span className="font-mono text-xs font-normal tracking-[0.16em] text-acid">
                      0{i + 1}
                    </span>
                    {link.label}
                  </motion.a>
                </li>
              ))}
            </ul>
            <div className="shell flex flex-wrap items-center justify-between gap-4 border-t border-line py-6 font-mono text-[0.6875rem] uppercase tracking-[0.16em] text-ash">
              <a href={`mailto:${profile.email}`} className="normal-case tracking-normal text-bone">
                {profile.email}
              </a>
              <span>{profile.location}</span>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  )
}
