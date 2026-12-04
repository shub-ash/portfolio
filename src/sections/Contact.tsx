import { useId, useRef, useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowUpRight, Check, Copy, LoaderCircle, Send, TriangleAlert } from 'lucide-react'
import { cn } from '@/lib/env'
import {
  ContactError,
  submitContact,
  validateContact,
  type ContactErrors,
  type ContactPayload,
} from '@/lib/contact'
import { profile } from '@/data/site'
import { Magnetic } from '@/components/ui/Magnetic'
import { SplitText } from '@/components/ui/SplitText'

const EASE = [0.16, 1, 0.3, 1] as const
const EMPTY: ContactPayload = { name: '', email: '', message: '', company: '' }

type Status =
  | { state: 'idle' }
  | { state: 'submitting' }
  | { state: 'success' }
  | { state: 'error'; message: string; showMailto: boolean }

function Field({
  label,
  name,
  error,
  children,
}: {
  label: string
  name: string
  error?: string
  children: (props: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => React.ReactNode
}) {
  const id = useId()
  const errorId = `${id}-error`
  return (
    <div className="group relative">
      <label htmlFor={id} className="eyebrow transition-colors duration-300 group-focus-within:text-acid">
        {label}
      </label>
      {children({ id, 'aria-invalid': !!error, 'aria-describedby': error ? errorId : undefined })}
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 transition-transform duration-700 ease-expo group-focus-within:scale-x-100',
          error ? 'scale-x-100 bg-red-400' : 'bg-acid',
        )}
      />
      {error ? (
        <p id={errorId} data-field-error={name} className="absolute -bottom-6 left-0 text-xs text-red-400">
          {error}
        </p>
      ) : null}
    </div>
  )
}

const inputClass =
  'mt-2 block w-full border-0 border-b border-bone/20 bg-transparent pb-3 pt-1 text-lg text-bone placeholder:text-bone/25 focus:outline-none md:text-xl'

function ContactForm() {
  const [values, setValues] = useState<ContactPayload>(EMPTY)
  const [errors, setErrors] = useState<ContactErrors>({})
  const [status, setStatus] = useState<Status>({ state: 'idle' })
  const formRef = useRef<HTMLFormElement>(null)

  const set = (key: keyof ContactPayload) => (e: { target: { value: string } }) => {
    setValues((v) => ({ ...v, [key]: e.target.value }))
    if (key in errors) setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (status.state === 'submitting') return

    const found = validateContact(values)
    setErrors(found)
    const firstInvalid = (['name', 'email', 'message'] as const).find((k) => found[k])
    if (firstInvalid) {
      formRef.current?.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus()
      return
    }

    setStatus({ state: 'submitting' })
    try {
      await submitContact(values)
      setValues(EMPTY)
      setStatus({ state: 'success' })
    } catch (err) {
      const known = err instanceof ContactError
      setStatus({
        state: 'error',
        message: known ? err.message : 'Something went wrong while sending your message.',
        showMailto: !known || err.kind !== 'rate-limited',
      })
    }
  }

  const mailto = `mailto:${profile.email}?subject=${encodeURIComponent(
    `Hello from ${values.name || 'your portfolio'}`,
  )}&body=${encodeURIComponent(values.message)}`

  return (
    <AnimatePresence mode="wait" initial={false}>
      {status.state === 'success' ? (
        <motion.div
          key="success"
          role="status"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.6, ease: EASE }}
          className="flex min-h-[26rem] flex-col justify-center rounded-2xl border border-acid/40 bg-acid/5 p-8 md:p-12"
        >
          <span className="flex size-12 items-center justify-center rounded-full bg-acid text-ink">
            <Check size={22} aria-hidden="true" />
          </span>
          <h3 className="display mt-8 text-5xl md:text-6xl">Message sent.</h3>
          <p className="mt-4 max-w-sm text-lg text-ash">
            Thanks for reaching out — I&rsquo;ll get back to you soon.
          </p>
          <button
            type="button"
            onClick={() => setStatus({ state: 'idle' })}
            className="eyebrow link-underline mt-10 self-start pb-1 text-bone"
          >
            Send another message
          </button>
        </motion.div>
      ) : (
        <motion.form
          key="form"
          ref={formRef}
          onSubmit={onSubmit}
          noValidate
          aria-label="Contact form"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.6, ease: EASE }}
          className="space-y-12"
        >
          <div className="grid gap-12 sm:grid-cols-2 sm:gap-8">
            <Field label="Your name" name="name" error={errors.name}>
              {(a11y) => (
                <input
                  {...a11y}
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  maxLength={120}
                  placeholder="Jane Doe"
                  value={values.name}
                  onChange={set('name')}
                  className={inputClass}
                />
              )}
            </Field>
            <Field label="Your email" name="email" error={errors.email}>
              {(a11y) => (
                <input
                  {...a11y}
                  name="email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  required
                  maxLength={254}
                  placeholder="jane@company.com"
                  value={values.email}
                  onChange={set('email')}
                  className={inputClass}
                />
              )}
            </Field>
          </div>

          <Field label="Your message" name="message" error={errors.message}>
            {(a11y) => (
              <textarea
                {...a11y}
                name="message"
                required
                rows={4}
                maxLength={4000}
                placeholder="Tell me about the project, role or idea…"
                value={values.message}
                onChange={set('message')}
                data-lenis-prevent
                className={cn(inputClass, 'resize-y')}
              />
            )}
          </Field>

          {/* Honeypot: hidden from people and assistive tech, tempting for bots. */}
          <div className="absolute -left-[9999px] size-px overflow-hidden" aria-hidden="true">
            <label>
              Company
              <input
                name="company"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={values.company}
                onChange={set('company')}
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-2">
            <Magnetic strength={0.25}>
              <button
                type="submit"
                disabled={status.state === 'submitting'}
                className="group relative inline-flex items-center gap-3 overflow-hidden rounded-full bg-acid px-8 py-5 font-mono text-xs font-medium uppercase tracking-[0.16em] text-ink disabled:opacity-70"
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-0 origin-bottom scale-y-0 rounded-full bg-bone transition-transform duration-500 ease-expo group-hover:scale-y-100 group-disabled:hidden"
                />
                <span className="relative">
                  {status.state === 'submitting' ? 'Sending…' : 'Send message'}
                </span>
                <span className="relative" aria-hidden="true">
                  {status.state === 'submitting' ? (
                    <LoaderCircle size={16} className="animate-spin" />
                  ) : (
                    <Send size={15} />
                  )}
                </span>
              </button>
            </Magnetic>

            <div aria-live="assertive" className="min-w-0 flex-1 basis-64">
              {status.state === 'error' ? (
                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-start gap-2.5 text-sm leading-relaxed text-red-300"
                >
                  <TriangleAlert size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
                  <span>
                    {status.message}{' '}
                    {status.showMailto ? (
                      <a href={mailto} className="text-bone underline underline-offset-4 hover:text-acid">
                        Email me directly instead.
                      </a>
                    ) : null}
                  </span>
                </motion.p>
              ) : null}
            </div>
          </div>
        </motion.form>
      )}
    </AnimatePresence>
  )
}

function CopyEmail() {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      window.location.href = `mailto:${profile.email}`
    }
  }
  return (
    <button
      type="button"
      onClick={copy}
      className="eyebrow flex items-center gap-2 rounded-full border border-bone/20 px-3.5 py-2 transition-colors duration-300 hover:border-acid hover:text-acid"
    >
      {copied ? <Check size={12} aria-hidden="true" /> : <Copy size={12} aria-hidden="true" />}
      <span aria-live="polite">{copied ? 'Copied' : 'Copy email'}</span>
    </button>
  )
}

const socials = [
  { label: 'LinkedIn', handle: 'in/shubashravi', href: profile.linkedin },
  { label: 'GitHub', handle: 'shub-ash', href: profile.github },
]

export function Contact() {
  return (
    <section id="contact" aria-labelledby="contact-title" className="relative overflow-hidden border-t border-line bg-coal py-28 md:py-44">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-1/3 left-1/2 size-[80vmax] -translate-x-1/2 rounded-full"
        style={{ background: 'radial-gradient(circle, rgb(200 255 46 / 0.07), transparent 60%)' }}
      />
      <div className="shell relative">
        <p className="eyebrow flex flex-wrap items-center gap-x-3 gap-y-4" data-reveal>
          <span className="text-acid">06</span>
          <span className="h-px w-8 bg-line" aria-hidden="true" />
          Contact
          {profile.available ? (
            <span className="flex w-full items-center gap-2.5 text-bone sm:ml-auto sm:w-auto">
              <span className="size-2 animate-pulse-dot rounded-full bg-acid" aria-hidden="true" />
              {profile.availabilityLabel}
            </span>
          ) : null}
        </p>

        <h2
          id="contact-title"
          data-split-reveal
          className="display mt-10 text-[clamp(3.5rem,13.5vw,15rem)]"
        >
          <SplitText text="Let’s build" />
          <br />
          <SplitText text="something" />{' '}
          <span className="mask-line">
            <span data-split-unit className="serif-accent text-acid">
              real.
            </span>
          </span>
        </h2>

        <div className="mt-20 grid gap-20 md:mt-32 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-5">
            <p className="eyebrow" data-reveal>
              Write to me
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-4" data-reveal>
              <Magnetic strength={0.15}>
                <a
                  href={`mailto:${profile.email}`}
                  data-cursor="Email"
                  className="display-soft link-underline break-all pb-1 text-[clamp(1.5rem,2.6vw,2.5rem)] text-bone"
                >
                  {profile.email}
                </a>
              </Magnetic>
              <CopyEmail />
            </div>

            <ul className="mt-14 border-t border-line">
              {socials.map((s) => (
                <li key={s.label} data-reveal>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-cursor="Open"
                    className="group flex items-center justify-between gap-6 border-b border-line py-6 transition-[padding] duration-500 ease-expo hover:px-3"
                  >
                    <span className="display text-4xl transition-colors duration-300 group-hover:text-acid md:text-5xl">
                      {s.label}
                    </span>
                    <span className="flex items-center gap-3 font-mono text-xs text-ash">
                      <span className="hidden sm:inline">{s.handle}</span>
                      <ArrowUpRight
                        size={20}
                        aria-hidden="true"
                        className="text-bone transition-transform duration-500 ease-expo group-hover:rotate-45 group-hover:text-acid"
                      />
                      <span className="sr-only">(opens in a new tab)</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-6 lg:col-start-7" data-reveal>
            <p className="eyebrow mb-10">Or send a message</p>
            <ContactForm />
          </div>
        </div>
      </div>
    </section>
  )
}
