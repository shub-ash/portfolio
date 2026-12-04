// Supabase Edge Function: POST /functions/v1/contact
// Validates a contact form submission and stores it with the service-role key.
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are injected by the platform —
// they never reach the browser.
//
// Optional secrets:
//   ALLOWED_ORIGINS  comma-separated list of origins allowed to call this function
//                    (e.g. "https://example.com,http://localhost:5173"). Defaults to "*".
import { createClient } from 'jsr:@supabase/supabase-js@2'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const RATE_WINDOW_MINUTES = 10
const RATE_MAX = 3

const allowedOrigins = (Deno.env.get('ALLOWED_ORIGINS') ?? '*')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean)

function corsHeaders(origin: string | null): Record<string, string> {
  const allowAll = allowedOrigins.includes('*')
  const allowed = allowAll ? '*' : origin && allowedOrigins.includes(origin) ? origin : allowedOrigins[0]
  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  }
}

async function sha256(value: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('')
}

Deno.serve(async (req) => {
  const cors = corsHeaders(req.headers.get('origin'))
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...cors, 'Content-Type': 'application/json' },
    })

  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  let body: Record<string, unknown>
  try {
    const raw = await req.text()
    if (raw.length > 16_000) return json({ error: 'Payload too large' }, 413)
    body = JSON.parse(raw)
  } catch {
    return json({ error: 'Invalid JSON' }, 400)
  }

  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const email = typeof body.email === 'string' ? body.email.trim() : ''
  const message = typeof body.message === 'string' ? body.message.trim() : ''
  const honeypot = typeof body.company === 'string' ? body.company : ''

  // Bots that fill the hidden field get a fake success and nothing is stored.
  if (honeypot) return json({ ok: true })

  if (name.length < 2 || name.length > 120) return json({ error: 'Invalid name' }, 422)
  if (email.length > 254 || !EMAIL_RE.test(email)) return json({ error: 'Invalid email' }, 422)
  if (message.length < 10 || message.length > 4000) return json({ error: 'Invalid message' }, 422)

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false } },
  )

  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown'
  const ipHash = await sha256(ip)

  const since = new Date(Date.now() - RATE_WINDOW_MINUTES * 60_000).toISOString()
  const { count, error: countError } = await supabase
    .from('contact_messages')
    .select('id', { count: 'exact', head: true })
    .eq('ip_hash', ipHash)
    .gte('created_at', since)

  if (countError) {
    console.error('rate-limit check failed', countError)
    return json({ error: 'Server error' }, 500)
  }
  if ((count ?? 0) >= RATE_MAX) return json({ error: 'Too many requests' }, 429)

  const { error } = await supabase.from('contact_messages').insert({
    name,
    email,
    message,
    ip_hash: ipHash,
    user_agent: (req.headers.get('user-agent') ?? '').slice(0, 300),
  })

  if (error) {
    console.error('insert failed', error)
    return json({ error: 'Server error' }, 500)
  }

  return json({ ok: true })
})
