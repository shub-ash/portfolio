import { useEffect, useState } from 'react'
import { ArrowUp } from 'lucide-react'
import { profile } from '@/data/site'
import { Magnetic } from '@/components/ui/Magnetic'

function useLocalTime(timeZone: string) {
  const format = () =>
    new Intl.DateTimeFormat('en-IN', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date())
  const [time, setTime] = useState(format)
  useEffect(() => {
    const id = window.setInterval(() => setTime(format()), 20_000)
    return () => window.clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeZone])
  return time
}

export function Footer() {
  const time = useLocalTime(profile.timeZone)

  return (
    <footer className="relative overflow-hidden border-t border-line">
      <div className="shell grid gap-8 py-10 font-mono text-[0.6875rem] uppercase tracking-[0.16em] text-ash sm:grid-cols-3 sm:items-center">
        <p>
          &copy; {new Date().getFullYear()} {profile.name}
        </p>
        <p className="sm:text-center">
          {profile.location} &mdash; <span className="tabular-nums text-bone">{time}</span> IST
        </p>
        <div className="sm:text-right">
          <Magnetic>
            <a
              href="#top"
              className="group inline-flex items-center gap-2 text-bone transition-colors hover:text-acid"
            >
              Back to top
              <ArrowUp
                size={14}
                aria-hidden="true"
                className="transition-transform duration-500 ease-expo group-hover:-translate-y-1"
              />
            </a>
          </Magnetic>
        </div>
      </div>
      <p
        aria-hidden="true"
        className="display text-outline pointer-events-none select-none whitespace-nowrap pb-[0.06em] text-center text-[19.5vw] leading-[0.8]"
      >
        Shubash<span className="text-acid [-webkit-text-stroke:0]">.</span>
      </p>
    </footer>
  )
}
