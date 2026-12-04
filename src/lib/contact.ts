export type ContactPayload = {
  name: string
  email: string
  message: string
  /** Honeypot — real users never fill this in. */
  company: string
}

export type ContactErrors = Partial<Record<'name' | 'email' | 'message', string>>

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function validateContact(p: ContactPayload): ContactErrors {
  const errors: ContactErrors = {}
  if (p.name.trim().length < 2) errors.name = 'Please enter your name.'
  if (!EMAIL_RE.test(p.email.trim())) errors.email = 'Please enter a valid email address.'
  const len = p.message.trim().length
  if (len < 10) errors.message = 'A little more detail, please (10+ characters).'
  else if (len > 4000) errors.message = 'Please keep it under 4000 characters.'
  return errors
}

export class ContactError extends Error {
  kind: 'not-configured' | 'rate-limited' | 'network' | 'server'
  constructor(kind: ContactError['kind'], message: string) {
    super(message)
    this.kind = kind
  }
}

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/**
 * Sends the message to the `contact` Supabase Edge Function.
 * The browser only ever holds the public anon key; the function validates the
 * payload again and writes with the service-role key, which stays server-side.
 */
export async function submitContact(payload: ContactPayload): Promise<void> {
  if (!SUPABASE_URL || SUPABASE_URL.includes('YOUR-PROJECT-REF')) {
    throw new ContactError('not-configured', 'The contact form is not connected yet.')
  }

  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 12_000)

  let res: Response
  try {
    res = await fetch(`${SUPABASE_URL.replace(/\/$/, '')}/functions/v1/contact`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(SUPABASE_ANON_KEY
          ? { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }
          : {}),
      },
      body: JSON.stringify({
        name: payload.name.trim(),
        email: payload.email.trim(),
        message: payload.message.trim(),
        company: payload.company,
      }),
    })
  } catch {
    throw new ContactError('network', 'Could not reach the server. Check your connection and try again.')
  } finally {
    window.clearTimeout(timeout)
  }

  if (res.status === 429) {
    throw new ContactError('rate-limited', 'Too many messages in a short time. Please try again later.')
  }
  if (!res.ok) {
    throw new ContactError('server', 'Something went wrong while sending your message.')
  }
}
