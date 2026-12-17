import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  ArrowRight, BarChart3, BookOpen, CircleHelp, Command, Compass, Download, History,
  Home, Moon, Palette, Search, Settings, Sun, Upload, User,
} from 'lucide-react'
import { useTheme } from '../../context/ThemeContext'
import { useAuth } from '../../context/AuthContext'
import { useDashboardData } from '../../context/DashboardContext'
import { useHotkeys } from '../../hooks/useHotkeys'
import { featureAnchor, featureCommands, featureTo, getFeature } from '../../lib/features'
import { cx } from './cx'
import Kbd from './Kbd'
import { useToast } from './Toast'

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Open dashboard', icon: Home, path: '/dashboard' },
  { id: 'new', label: 'Upload a resume and start', icon: Upload, path: '/upload' },
  { id: 'history', label: 'Open interview history', icon: History, path: '/history' },
  { id: 'profile', label: 'Open profile', icon: User, path: '/profile' },
  { id: 'settings', label: 'Open profile settings', icon: Settings, path: '/profile#settings' },
  { id: 'ats', label: 'Open resume proof score', icon: Palette, path: '/ats' },
]

export default function CommandPalette({ open, onOpenChange }) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef(null)
  const listRef = useRef(null)
  const navigate = useNavigate()
  const reduce = useReducedMotion()
  const { theme, toggleTheme } = useTheme()
  const { user } = useAuth()
  const dashboard = useDashboardData()
  const toast = useToast()

  useHotkeys('mod+k', (event) => {
    event.preventDefault()
    onOpenChange(!open)
  }, { allowInInputs: true })

  useEffect(() => {
    if (open) {
      setQuery('')
      setActive(0)
      window.setTimeout(() => inputRef.current?.focus(), 40)
    }
  }, [open])

  const commands = useMemo(() => {
    if (!user) {
      const guestNav = [
        { id: 'guide', label: 'Open feature guide', icon: BookOpen, path: '/dashboard' },
        { id: 'how', label: 'How MockAI works', icon: Compass, path: '/dashboard#how-it-works' },
        { id: 'report', label: 'Sample report', icon: BarChart3, path: '/dashboard#sample-report' },
        { id: 'faq', label: 'FAQ', icon: CircleHelp, path: '/dashboard#faq' },
      ].map(item => ({
        ...item,
        group: 'Guide',
        keywords: 'feature guide public dashboard sample report faq',
        run: () => navigate(item.path),
      }))

      return [
        ...guestNav,
        ...featureCommands({ scope: 'guest' }).map(command => ({
          id: command.id,
          label: command.label,
          icon: command.icon,
          group: 'Feature guide',
          keywords: command.keywords,
          disabled: command.disabled,
          run: () => {
            if (command.disabled) {
              toast.info(`${command.feature.name} is coming soon. ${command.feature.disabledReason || ''}`.trim())
              return
            }
            navigate(`/dashboard#${featureAnchor(command.feature)}`)
          },
        })),
        {
          id: 'theme',
          label: theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme',
          icon: theme === 'dark' ? Sun : Moon,
          group: 'Preferences',
          keywords: 'appearance color mode',
          run: toggleTheme,
        },
        {
          id: 'login',
          label: 'Log in or create account',
          icon: User,
          group: 'Account',
          keywords: 'sign in register otp',
          run: () => navigate('/login'),
        },
      ]
    }

    const base = [
      ...NAV_ITEMS.map(item => ({
        ...item,
        group: 'Navigate',
        run: () => navigate(item.path),
      })),
      ...featureCommands().map(command => ({
        id: command.id,
        label: command.label,
        icon: command.icon,
        group: 'Features',
        keywords: command.keywords,
        disabled: command.disabled,
        run: () => {
          if (command.disabled) {
            toast.info(`${command.feature.name} is coming soon. ${command.feature.disabledReason || ''}`.trim())
            return
          }
          navigate(featureTo(command.feature, command.prefill))
        },
      })),
      ...((dashboard?.data?.recent || []).slice(0, 4).map(item => {
        const feature = getFeature(item.featureId)
        return {
          id: `recent-${item.id}`,
          label: `Recent: ${item.title}${item.score != null ? ` (${item.score}%)` : ''}`,
          icon: feature?.icon || History,
          group: 'Recent reports',
          keywords: item.title,
          run: () => navigate(item.href),
        }
      })),
      {
        id: 'theme',
        label: theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme',
        icon: theme === 'dark' ? Sun : Moon,
        group: 'Preferences',
        keywords: 'appearance color mode',
        run: toggleTheme,
      },
      {
        id: 'last-report',
        label: 'Download last report',
        icon: Download,
        group: 'Actions',
        keywords: 'pdf results',
        run: () => {
          const last = localStorage.getItem('mockai_last_session')
          if (!last) {
            toast.push('No completed interview found yet.', { tone: 'warning' })
            return
          }
          navigate(`/results/${last}`)
        },
      },
      {
        id: 'feature-guide',
        label: 'Open feature guide',
        icon: BookOpen,
        group: 'Help',
        keywords: 'help guide features how it works',
        run: () => window.dispatchEvent(new CustomEvent('mockai:feature-guide')),
      },
      {
        id: 'shortcuts',
        label: 'Keyboard shortcuts',
        icon: Command,
        group: 'Help',
        keywords: 'keys help',
        run: () => toast.info('Cmd/Ctrl+K palette · N new interview · P practice · / search · ? help'),
      },
    ]
    return base
  }, [navigate, theme, toggleTheme, user, toast, dashboard?.data?.recent])

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return commands
    return commands.filter(command =>
      `${command.label} ${command.group} ${command.keywords || ''}`.toLowerCase().includes(term),
    )
  }, [commands, query])

  useEffect(() => { setActive(0) }, [query])

  useEffect(() => {
    const node = listRef.current?.children?.[active]
    node?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const groups = useMemo(() => {
    const map = new Map()
    filtered.forEach(command => {
      if (!map.has(command.group)) map.set(command.group, [])
      map.get(command.group).push(command)
    })
    return [...map.entries()]
  }, [filtered])

  const flat = groups.flatMap(([, items]) => items)

  const run = (command) => {
    if (!command) return
    onOpenChange(false)
    command.run()
  }

  const onKeyDown = (event) => {
    if (event.key === 'ArrowDown') { event.preventDefault(); setActive(index => Math.min(flat.length - 1, index + 1)) }
    if (event.key === 'ArrowUp') { event.preventDefault(); setActive(index => Math.max(0, index - 1)) }
    if (event.key === 'Enter') { event.preventDefault(); run(flat[active]) }
    if (event.key === 'Escape') onOpenChange(false)
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[95] flex items-start justify-center p-4 pt-[12vh] sm:pt-[16vh]"
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduce ? undefined : { opacity: 0 }}
        >
          <button type="button" tabIndex={-1} aria-label="Close command palette" className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={() => onOpenChange(false)} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            initial={reduce ? false : { opacity: 0, y: -14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? undefined : { opacity: 0, y: -8, scale: 0.985 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="glass-strong relative z-10 w-full max-w-xl overflow-hidden rounded-3xl shadow-2xl"
            onKeyDown={onKeyDown}
          >
            <div className="flex items-center gap-3 border-b border-[var(--glass-border)] px-4 py-3.5">
              <Search className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden />
              <input
                ref={inputRef}
                value={query}
                onChange={event => setQuery(event.target.value)}
                placeholder="Search features, pages, actions…"
                className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-muted"
                aria-label="Search commands"
                role="combobox"
                aria-expanded="true"
                aria-controls="command-list"
                aria-activedescendant={flat[active] ? `command-${flat[active].id}` : undefined}
              />
              <Kbd>esc</Kbd>
            </div>

            <div ref={listRef} id="command-list" role="listbox" className="max-h-[min(56vh,420px)] overflow-y-auto p-2">
              {flat.length === 0 && (
                <p className="px-3 py-10 text-center text-sm text-ink-muted">No commands match “{query}”.</p>
              )}
              {groups.map(([group, items]) => (
                <div key={group} className="mb-1">
                  <p className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-ink-muted">{group}</p>
                  {items.map(command => {
                    const index = flat.indexOf(command)
                    const Icon = command.icon
                    return (
                      <button
                        key={command.id}
                        id={`command-${command.id}`}
                        type="button"
                        role="option"
                        aria-selected={index === active}
                        aria-disabled={command.disabled || undefined}
                        onMouseEnter={() => setActive(index)}
                        onClick={() => run(command)}
                        className={cx(
                          'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition',
                          command.disabled && 'opacity-55',
                          index === active ? 'bg-violet-400/12 text-ink' : 'text-ink-muted hover:bg-white/[0.05] hover:text-ink',
                        )}
                      >
                        <span className={cx('flex h-8 w-8 items-center justify-center rounded-lg border', index === active ? 'border-violet-400/40 bg-violet-400/15 text-violet-200' : 'border-white/10 bg-white/[0.04]')}>
                          <Icon className="h-4 w-4" aria-hidden />
                        </span>
                        <span className="flex-1">{command.label}</span>
                        {command.disabled && <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-ink-muted">Coming soon</span>}
                        {index === active && !command.disabled && <ArrowRight className="h-3.5 w-3.5 text-violet-300" aria-hidden />}
                      </button>
                    )
                  })}
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-[var(--glass-border)] px-4 py-2.5 text-[10px] text-ink-muted">
              <span className="flex items-center gap-2"><Command className="h-3 w-3" /> MockAI command palette</span>
              <span className="flex items-center gap-2">
                <span className="flex items-center gap-1"><Kbd>↑</Kbd><Kbd>↓</Kbd> move</span>
                <span className="flex items-center gap-1"><Kbd>↵</Kbd> open</span>
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
