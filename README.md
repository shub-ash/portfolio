# Shubash Ravichandran — Portfolio

Interactive portfolio built with React 19, TypeScript, Tailwind CSS v4, GSAP + ScrollTrigger,
Motion (Framer Motion), React Three Fiber and Lenis.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build
```

## Edit content

All copy lives in [`src/data/site.ts`](src/data/site.ts) — profile, metrics, technologies,
case studies, experience and education. Components only render what is in that file.

- `profile.available` toggles the "Open to new opportunities" indicators.
- The résumé served at `/Shubash-Ravichandran-Resume.pdf` is generated from
  [`scripts/resume.html`](scripts/resume.html). Either drop your own PDF over the one in
  `public/`, or edit the HTML and run `npm run resume` (needs local Chrome).

## Contact form (Supabase)

The form posts to a Supabase Edge Function. Until it is configured, submitting shows an
error with an "email me directly" fallback — it never pretends to have sent.

1. Create a Supabase project and install the [Supabase CLI](https://supabase.com/docs/guides/cli).
2. `supabase link --project-ref <your-ref>`
3. `supabase db push` — creates `contact_messages` (RLS on, no public policies).
4. `supabase functions deploy contact` — deploys `supabase/functions/contact`.
5. Optional: `supabase secrets set ALLOWED_ORIGINS=https://your-domain.com` to lock CORS down.
6. Copy `.env.example` to `.env.local` and fill in the project URL and anon key.

The browser only ever sees the public URL and anon key. The service-role key stays inside
the Edge Function, which re-validates input, drops honeypot submissions and rate-limits
to 3 messages per 10 minutes per IP. Read messages in the Supabase table editor.

## Structure

```
src/
  data/site.ts            content
  lib/                    gsap setup, env helpers, contact client, scroll reveals,
                          stage.ts (state shared between the DOM and the 3D scenes)
  providers/SmoothScroll  Lenis, driven by the GSAP ticker
  components/ui           Button, Magnetic, Cursor, SplitText, Counter, CommandPalette, …
  components/layout       Nav, Preloader, Footer
  components/three        WebGL, all lazy-loaded:
                            HeroScene + Stack   the hero's full-stack model
                            ProjectScene        scroll-driven concept scenes for the case studies
                            studio.ts           procedural lighting + shared helpers
  sections/               Hero, Marquee, About, Impact, TechUniverse, Work, Experience, Contact
supabase/                 migration + `contact` Edge Function
scripts/                  résumé source + PDF generator
```

## Motion & accessibility

- `prefers-reduced-motion` disables the preloader, smooth scroll, custom cursor, scroll
  animations and the WebGL render loop (a single static frame is drawn instead).
- The custom cursor and magnetic effects only run on mouse/trackpad devices.
- 3D scenes render only while on screen. Without WebGL the hero falls back to a CSS orb and
  the case studies to their 2D concept diagrams (also used under reduced motion).
- Under reduced motion the hero is not pinned, so there is no scroll-driven exploded view.
- Scroll-reveal attributes: `data-reveal`, `data-split-reveal`, `data-parallax="0.2"`.

## Before deploying

- Add `og:image`, `og:url` and a canonical link in `index.html` once the domain is known.
