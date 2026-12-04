import { useRef, useState } from 'react'
import { MotionConfig } from 'motion/react'
import { prefersReducedMotion } from '@/lib/env'
import { useScrollReveals } from '@/lib/useScrollReveals'
import { SmoothScroll } from '@/providers/SmoothScroll'
import { CommandPalette } from '@/components/ui/CommandPalette'
import { Cursor } from '@/components/ui/Cursor'
import { Footer } from '@/components/layout/Footer'
import { Nav } from '@/components/layout/Nav'
import { Preloader } from '@/components/layout/Preloader'
import { About } from '@/sections/About'
import { Contact } from '@/sections/Contact'
import { Experience } from '@/sections/Experience'
import { Hero } from '@/sections/Hero'
import { Impact } from '@/sections/Impact'
import { Marquee } from '@/sections/Marquee'
import { TechUniverse } from '@/sections/TechUniverse'
import { Work } from '@/sections/Work'

export default function App() {
  // Reduced-motion users skip the intro curtain entirely.
  const [skipIntro] = useState(prefersReducedMotion)
  const [ready, setReady] = useState(skipIntro)
  const main = useRef<HTMLElement>(null)
  useScrollReveals(main)

  return (
    <MotionConfig reducedMotion="user">
      <SmoothScroll paused={!ready}>
        <a
          href="#main"
          className="fixed left-4 top-4 z-[95] -translate-y-24 rounded-full bg-acid px-5 py-3 font-mono text-xs uppercase tracking-[0.14em] text-ink transition-transform focus:translate-y-0"
        >
          Skip to content
        </a>

        {skipIntro ? null : <Preloader onDone={() => setReady(true)} />}
        <Cursor />
        <Nav visible={ready} />

        <main ref={main} id="main" tabIndex={-1} className="outline-none">
          <Hero ready={ready} />
          <Marquee />
          <About />
          <Impact />
          <TechUniverse />
          <Work />
          <Experience />
          <Contact />
        </main>
        <Footer />
        <CommandPalette />

        {/* Film grain over everything */}
        <div aria-hidden="true" className="grain pointer-events-none fixed inset-0 z-[80] opacity-[0.07] mix-blend-overlay" />
      </SmoothScroll>
    </MotionConfig>
  )
}
