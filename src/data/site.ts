/**
 * Single source of truth for portfolio content.
 * Everything here comes from the resume — do not add unverified claims.
 */

export const profile = {
  name: 'Shubash Ravichandran',
  firstName: 'Shubash',
  lastName: 'Ravichandran',
  title: 'Full Stack Software Engineer',
  location: 'Chennai, India',
  timeZone: 'Asia/Kolkata',
  positioning:
    'Creative Full Stack Engineer building intelligent, scalable and high-performance digital experiences.',
  tagline: ['Engineering Ideas.', 'Building Experiences.', 'Creating Impact.'],
  heroSupport: 'Full Stack Engineer crafting intelligent digital experiences.',
  heroIntro: 'I turn complex ideas into scalable digital products.',
  /** Flip to false to hide the availability indicators across the site. */
  available: true,
  availabilityLabel: 'Open to new opportunities',
  email: 'shubashravi@gmail.com',
  linkedin: 'https://linkedin.com/in/shubashravi',
  github: 'https://github.com/shub-ash',
  resumeUrl: '/Shubash-Ravichandran-Resume.pdf',
  resumeFileName: 'Shubash-Ravichandran-Resume.pdf',
} as const

export const navLinks = [
  { id: 'about', label: 'About' },
  { id: 'impact', label: 'Impact' },
  { id: 'stack', label: 'Stack' },
  { id: 'work', label: 'Work' },
  { id: 'experience', label: 'Experience' },
  { id: 'contact', label: 'Contact' },
] as const

export const about = {
  statement:
    'Full Stack Software Engineer with 5+ years of experience designing, building and deploying production-grade web applications across financial services, telecom and AI-driven product intelligence.',
  domains: ['Financial services', 'Telecom', 'AI-driven product intelligence'],
  coreStack: ['React.js', 'Next.js', 'TypeScript', 'Node.js', 'Express.js', 'PostgreSQL', 'MongoDB'],
  practice: [
    'Scalable architecture',
    'API development',
    'Performance optimization',
    'Enterprise applications',
    'AI-assisted engineering',
    'Technical leadership',
  ],
} as const

export type MetricViz = 'years' | 'reduction' | 'coverage' | 'team'

export const metrics: {
  value: number
  suffix: string
  label: string
  detail: string
  viz: MetricViz
}[] = [
  {
    value: 5,
    suffix: '+',
    label: 'Years of professional experience',
    detail: 'Shipping production software since May 2021.',
    viz: 'years',
  },
  {
    value: 40,
    suffix: '%',
    label: 'Reduction in initial page load times',
    detail: 'Performance engineering on enterprise applications.',
    viz: 'reduction',
  },
  {
    value: 80,
    suffix: '%+',
    label: 'Automated test coverage',
    detail: 'Automated testing as a default, not an afterthought.',
    viz: 'coverage',
  },
  {
    value: 4,
    suffix: '',
    label: 'Engineers led as team lead',
    detail: 'Sprint planning, task allocation, code reviews and delivery.',
    viz: 'team',
  },
]

export type TechCategoryId = 'frontend' | 'backend' | 'data' | 'testing' | 'cloud' | 'ai'

export const techCategories: { id: TechCategoryId; label: string; blurb: string }[] = [
  { id: 'frontend', label: 'Frontend', blurb: 'Interfaces, state and design systems.' },
  { id: 'backend', label: 'Backend', blurb: 'APIs, services and real-time transport.' },
  { id: 'data', label: 'Databases', blurb: 'Relational, document and in-memory stores.' },
  { id: 'testing', label: 'Testing', blurb: 'Unit, component and end-to-end coverage.' },
  { id: 'cloud', label: 'Cloud & DevOps', blurb: 'Build, ship and run.' },
  { id: 'ai', label: 'AI workflows', blurb: 'AI-assisted engineering.' },
]

export type Tech = {
  name: string
  /** Short label used on the orbit where space is tight. */
  short?: string
  category: TechCategoryId
  /** Orbit ring, 0 = innermost. */
  ring: 0 | 1 | 2
  description: string
}

export const technologies: Tech[] = [
  // Ring 2 — Frontend + Cloud & DevOps
  { name: 'React.js', short: 'React', category: 'frontend', ring: 2, description: 'Component-driven UI library — the foundation of most interfaces I build.' },
  { name: 'Next.js', category: 'frontend', ring: 2, description: 'React framework for server rendering, routing and full-stack delivery.' },
  { name: 'TypeScript', category: 'frontend', ring: 2, description: 'Static typing across frontend and backend for safer, self-documenting code.' },
  { name: 'Svelte', category: 'frontend', ring: 2, description: 'Compiler-first UI framework with minimal runtime overhead.' },
  { name: 'Qwik', category: 'frontend', ring: 2, description: 'Resumable framework built around instant-loading pages.' },
  { name: 'Tailwind CSS', short: 'Tailwind', category: 'frontend', ring: 2, description: 'Utility-first styling for consistent, fast-moving design systems.' },
  { name: 'Redux', category: 'frontend', ring: 2, description: 'Predictable global state management for complex enterprise UIs.' },
  { name: 'AWS', category: 'cloud', ring: 2, description: 'Cloud infrastructure for deploying and running production applications.' },
  { name: 'Docker', category: 'cloud', ring: 2, description: 'Containerized, reproducible environments from laptop to production.' },
  { name: 'GitHub Actions', short: 'GH Actions', category: 'cloud', ring: 2, description: 'CI/CD pipelines that test, build and deploy on every change.' },
  { name: 'Jenkins', category: 'cloud', ring: 2, description: 'Automation server for build and delivery pipelines.' },
  { name: 'Vite', category: 'cloud', ring: 2, description: 'Fast build tooling and dev server for modern frontends.' },
  // Ring 1 — Backend + Testing
  { name: 'Node.js', category: 'backend', ring: 1, description: 'JavaScript runtime powering my services and APIs.' },
  { name: 'Express.js', short: 'Express', category: 'backend', ring: 1, description: 'Minimal, flexible web framework for building HTTP APIs.' },
  { name: 'REST APIs', short: 'REST', category: 'backend', ring: 1, description: 'Resource-oriented API design for scalable client–server contracts.' },
  { name: 'GraphQL', category: 'backend', ring: 1, description: 'Typed query language letting clients ask for exactly what they need.' },
  { name: 'WebSockets', category: 'backend', ring: 1, description: 'Persistent connections for real-time dashboards and collaboration.' },
  { name: 'Jest', category: 'testing', ring: 1, description: 'Unit and integration test runner for JavaScript and TypeScript.' },
  { name: 'React Testing Library', short: 'RTL', category: 'testing', ring: 1, description: 'Component tests that exercise the UI the way users do.' },
  { name: 'Cypress', category: 'testing', ring: 1, description: 'End-to-end browser testing for critical user journeys.' },
  // Ring 0 — Databases + AI workflows
  { name: 'PostgreSQL', short: 'Postgres', category: 'data', ring: 0, description: 'Relational database for transactional, strongly-consistent data.' },
  { name: 'MongoDB', category: 'data', ring: 0, description: 'Document database for flexible, evolving data models.' },
  { name: 'Redis', category: 'data', ring: 0, description: 'In-memory store for caching and fast ephemeral data.' },
  { name: 'Claude', category: 'ai', ring: 0, description: 'AI pair-programmer in my day-to-day engineering workflow.' },
  { name: 'Codex', category: 'ai', ring: 0, description: 'AI coding agent for accelerating implementation work.' },
  { name: 'Model Context Protocol', short: 'MCP', category: 'ai', ring: 0, description: 'Open protocol for connecting AI models to tools and data sources.' },
]

export type ProjectId = 'falcon' | 'edenred' | 'tesseract'

export type Project = {
  id: ProjectId
  index: string
  name: string
  title: string
  description?: string
  tech: string[]
  contributions: string[]
}

export const projects: Project[] = [
  {
    id: 'falcon',
    index: '01',
    name: 'Falcon.ai',
    title: 'AI-Native Product Intelligence Platform',
    description: 'An AI-native platform covering the product cycle from design to research to validation.',
    tech: ['Next.js', 'TypeScript', 'Node.js', 'REST APIs', 'Event Tracking', 'Real-Time Analytics'],
    contributions: [
      'Led full-stack architecture and frontend technical direction.',
      'Engineered a pipeline converting product requirements into interactive prototypes.',
      'Implemented real-time user behavior capture and event tracking.',
      'Built decision intelligence interfaces with actionable recommendations and auditable evidence trails.',
    ],
  },
  {
    id: 'edenred',
    index: '02',
    name: 'Edenred',
    title: 'Enterprise Financial Services Platform',
    tech: ['React.js', 'TypeScript', 'Redux', 'Node.js', 'Express.js', 'PostgreSQL'],
    contributions: [
      'Developed payroll management, money transfers and leave management modules.',
      'Doubled initial page load speed through code splitting and API optimization.',
      'Rolled out a unified design system and shared code quality standards.',
    ],
  },
  {
    id: 'tesseract',
    index: '03',
    name: 'Reliance Jio Tesseract',
    title: 'Enterprise Learning & Collaboration Platform',
    tech: ['React.js', 'Node.js', 'Express.js', 'MongoDB', 'PostgreSQL', 'REST APIs', 'WebSockets'],
    contributions: [
      'Led a team of four engineers.',
      'Owned sprint planning, task allocation, code reviews and delivery.',
      'Built Learning & Development, Communication & Collaboration and Job Management modules.',
      'Architected a shared media library for images, audio, video and GLB 3D models.',
      'Developed real-time analytics dashboards using WebSockets.',
    ],
  },
]

export const experience = {
  company: 'Flyers Soft Private Limited',
  role: 'Full Stack Software Engineer',
  duration: 'May 2021 – Present',
  startYear: 2021,
  location: 'Chennai, India',
  highlights: [
    'Enterprise full-stack application development.',
    'Frontend architecture and reusable design systems.',
    'Scalable APIs and database design.',
    'Performance engineering.',
    'Automated testing.',
    'AWS deployment and CI/CD.',
    'AI-assisted development workflows.',
  ],
} as const

export const education = {
  degree: 'Bachelor of Engineering',
  field: 'Electronics & Communication Engineering',
  school: 'MNM Jain Engineering College, Chennai',
  graduated: '2021',
} as const

/**
 * The hero's 3D full-stack model, top layer first. Each layer lists
 * technologies from the stack above — nothing here that is not elsewhere in
 * this file.
 */
export const stackLayers = [
  { id: 'interface', label: 'Interface', tech: 'React · Next.js · TypeScript' },
  { id: 'api', label: 'API', tech: 'Node.js · Express · GraphQL · REST' },
  { id: 'realtime', label: 'Real-time & cloud', tech: 'WebSockets · Docker · AWS' },
  { id: 'data', label: 'Data', tech: 'PostgreSQL · MongoDB · Redis' },
] as const

/**
 * Requests a visitor can send through the model. Every response body is a
 * fact from the profile, metrics or case studies above.
 */
export const stackRequests = [
  { method: 'GET', path: '/api/profile', status: '200 OK', body: 'Full Stack Software Engineer · Chennai' },
  { method: 'GET', path: '/api/experience', status: '200 OK', body: '5+ years' },
  { method: 'GET', path: '/api/stack', status: '200 OK', body: 'React · Node.js · PostgreSQL' },
  { method: 'GET', path: '/api/work', status: '200 OK', body: 'Falcon.ai · Edenred · Reliance Jio Tesseract' },
  { method: 'POST', path: '/api/hello', status: '201 Created', body: 'Let’s talk' },
] as const
