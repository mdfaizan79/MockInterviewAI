import { Link } from 'react-router-dom'
import { Github, Linkedin, Twitter, Sparkles, ArrowUpRight } from 'lucide-react'
import Logo from './Logo'

const COLUMNS = [
  {
    title: 'Product',
    links: [
      { label: 'Start an interview', to: '/upload' },
      { label: 'Interview history', to: '/history' },
      { label: 'Profile', to: '/profile' },
      { label: 'Design system', to: '/design' },
    ],
  },
  {
    title: 'Tools',
    links: [
      { label: 'ATS resume check', to: '/ats' },
      { label: 'Practice mistakes', to: '/practice' },
      { label: 'Job description interview', to: '/jd-interview' },
      { label: 'Project deep dive', to: '/project-deepdive' },
    ],
  },
  {
    title: 'Learn',
    links: [
      { label: 'Resume proof score', to: '/#proof' },
      { label: 'How it works', to: '/#how' },
      { label: 'Sample report', to: '/#report' },
      { label: 'FAQ', to: '/#faq' },
    ],
  },
]

export default function Footer() {
  const columns = COLUMNS.map(column => ({
    ...column,
    links: column.links.filter(link => import.meta.env.DEV || link.to !== '/design'),
  }))

  return (
    <footer className="relative mt-16 overflow-hidden border-t border-[var(--glass-border)] sm:mt-24">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(124,92,255,.7),rgba(34,211,238,.5),transparent)]" />
      <div className="pointer-events-none absolute -top-32 left-1/2 h-64 w-[min(90vw,640px)] -translate-x-1/2 rounded-full bg-violet-500/10 blur-3xl" />
      <div className="page-shell relative py-10 sm:py-14">
        <div className="grid gap-8 lg:grid-cols-[1.4fr_2fr] lg:gap-10">
          <div className="min-w-0">
            <Logo />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-ink-muted">
              Turn your real resume into a focused AI mock interview. Prove your skills, see exactly what to fix, and walk in ready.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {[Github, Twitter, Linkedin].map((Icon, index) => (
                <a
                  key={index}
                  href="#"
                  onClick={event => event.preventDefault()}
                  className="btn-icon h-11 w-11"
                  aria-label={['GitHub', 'Twitter', 'LinkedIn'][index]}
                >
                  <Icon className="h-4 w-4" aria-hidden />
                </a>
              ))}
            </div>
            <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-lime-400/20 bg-lime-400/[0.07] px-3 py-1.5 text-[11px] font-semibold text-lime-300">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lime-400 opacity-70" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-lime-400" />
              </span>
              All systems operational
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 xs:grid-cols-2 sm:grid-cols-3 sm:gap-8">
            {columns.map(column => (
              <div key={column.title} className="min-w-0">
                <h3 className="text-[11px] font-bold uppercase tracking-[0.18em] text-ink-muted">{column.title}</h3>
                <ul className="mt-2.5 space-y-0.5 sm:mt-3.5 sm:space-y-1.5">
                  {column.links.map(link => (
                    <li key={link.label} className="min-w-0">
                      <Link to={link.to} className="group inline-flex min-h-11 min-w-11 items-center gap-1 py-1 text-sm text-ink-muted transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]">
                        {link.label}
                        <ArrowUpRight className="h-3 w-3 shrink-0 opacity-0 transition group-hover:opacity-100" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-3 border-t border-[var(--glass-border)] pt-6 sm:mt-12 sm:flex-row sm:items-center sm:gap-4">
          <p className="text-xs text-ink-muted">© {new Date().getFullYear()} MockAI. Built for candidates who want signal, not noise.</p>
          <p className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
            <Sparkles className="h-3.5 w-3.5 text-violet-300" aria-hidden />
            AI interview studio · v2.0
          </p>
        </div>
      </div>
    </footer>
  )
}
