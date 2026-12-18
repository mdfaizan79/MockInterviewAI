import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  AlertCircle, ArrowRight, BadgeCheck, BarChart3, BookOpen, Briefcase, Calendar,
  Check, ChevronRight, Crosshair, ExternalLink, FileText, Flame, Github, Globe,
  GraduationCap, Linkedin, LogOut, Mail, Mic, Pencil, Plus, RefreshCw, ShieldCheck,
  Smartphone, Sparkles, Target, TrendingUp, Trophy, Trash2, Zap,
} from 'lucide-react'
import AppHeader from '../components/AppHeader'
import Footer from '../components/layout/Footer'
import StickerBadge from '../components/StickerBadge'
import {
  Avatar, Badge, Button, Chip, EmptyState, Input, Modal, ProgressBar,
  Skeleton, Slider, Textarea, useToast,
} from '../components/ui'
import { ProgressLine } from '../components/charts'
import { useAuth } from '../context/AuthContext'
import { messageFrom, profileAPI } from '../services/api'
import { formatDate, scoreTone } from '../lib/formatters'
import { cx } from '../components/ui/cx'

const AVATAR_CHOICES = ['🧑‍💻', '👩‍💻', '🦊', '🚀', '🐼', '🦉', '🐙', '⚡', '🎯', '🌟', '🧠', '🔥']

const TONE_TEXT = {
  lime: 'text-lime-300',
  cyan: 'text-cyan-300',
  amber: 'text-amber-300',
  rose: 'text-rose-300',
}

const TONE_GLOW = {
  violet: 'bg-violet-500/25',
  cyan: 'bg-cyan-500/20',
  amber: 'bg-amber-500/20',
  lime: 'bg-lime-500/20',
}

const LINK_META = [
  { key: 'github', label: 'GitHub', icon: Github },
  { key: 'linkedin', label: 'LinkedIn', icon: Linkedin },
  { key: 'portfolio', label: 'Portfolio', icon: Globe },
]

function StatCard({ icon: Icon, label, value, hint, tone = 'violet', delay = 0 }) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduce ? 0 : 0.4, delay: reduce ? 0 : delay, ease: [0.16, 1, 0.3, 1] }}
      className="card relative min-w-0 overflow-hidden p-4 sm:p-5"
    >
      <div aria-hidden className={cx('pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full blur-2xl', TONE_GLOW[tone] || TONE_GLOW.violet)} />
      <div className="relative min-w-0">
        <div className="flex items-center justify-between gap-2">
          <p className="min-w-0 break-words-safe text-[10px] font-bold uppercase tracking-[0.16em] text-ink-muted">{label}</p>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04]">
            <Icon className="h-4 w-4 text-ink-muted" aria-hidden />
          </span>
        </div>
        <p className="mt-2 break-words-safe font-display text-2xl font-semibold leading-none text-ink sm:text-3xl">{value}</p>
        <p className="mt-1.5 break-words-safe text-[11px] font-medium text-ink-muted">{hint}</p>
      </div>
    </motion.div>
  )
}

function SectionCard({ title, subtitle, icon: Icon, action, children, className = '', delay = 0, id }) {
  const reduce = useReducedMotion()
  return (
    <motion.section
      initial={reduce ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduce ? 0 : 0.4, delay: reduce ? 0 : delay, ease: [0.16, 1, 0.3, 1] }}
      className={cx('card relative min-w-0 overflow-hidden p-4 xs:p-5 sm:p-6', className)}
      aria-labelledby={id}
    >
      <div className="mb-4 flex min-w-0 flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 id={id} className="flex min-w-0 flex-wrap items-center gap-2 break-words-safe font-display text-base font-semibold tracking-tight text-ink">
            {Icon && <Icon className="h-4 w-4 shrink-0 text-violet-300" aria-hidden />} <span className="min-w-0 break-words-safe">{title}</span>
          </h2>
          {subtitle && <p className="mt-1 break-words-safe text-xs leading-relaxed text-ink-muted">{subtitle}</p>}
        </div>
        {action && <div className="max-w-full shrink-0">{action}</div>}
      </div>
      {children}
    </motion.section>
  )
}

export default function Profile() {
  const { user, updateProfile, logout } = useAuth()
  const navigate = useNavigate()
  const reduce = useReducedMotion()
  const toast = useToast()

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(false)
  const [deleteResumeOpen, setDeleteResumeOpen] = useState(false)
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false)
  const [busyResume, setBusyResume] = useState(false)
  const [busyDelete, setBusyDelete] = useState(false)

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true)
    setError('')
    try {
      const response = await profileAPI.get()
      setData(response.data)
    } catch (loadError) {
      setError(messageFrom(loadError, 'Could not load your profile. Please try again.'))
    } finally {
      if (!silent) setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const profileUser = data?.user || user
  const stats = data?.stats || { totalTests: 0, averageScore: 0, bestScore: 0, totalBadges: 0 }
  const progress = data?.progress || []
  const badges = data?.badges || []
  const recent = data?.recent || []
  const streak = data?.streak || { current: 0, longest: 0, activeToday: false }
  const weeklyGoal = data?.weeklyGoal || { completed: 0, goal: profileUser?.weeklyGoal || 3, percent: 0 }
  const skillProgress = data?.skillProgress || []
  const weakTopics = data?.weakTopics || []
  const recommended = data?.recommended || {
    skill: 'JavaScript',
    reason: 'Take a quick test to build your baseline.',
    level: 'junior',
  }

  const chartData = useMemo(
    () => progress.map(point => ({
      name: formatDate(point.date, { month: 'short', day: 'numeric' }),
      score: Math.round(Number(point.score) || 0),
    })),
    [progress],
  )

  const savedResume = profileUser?.savedResume
  const weeklyTone = weeklyGoal.percent >= 100 ? 'lime' : weeklyGoal.percent >= 50 ? 'cyan' : 'amber'

  const handleLogout = async () => {
    await logout()
    navigate('/', { replace: true })
  }

  const handleDeleteResume = async () => {
    setBusyResume(true)
    try {
      await profileAPI.deleteResume()
      toast.success('Saved resume removed from your profile.', { title: 'Deleted' })
      setDeleteResumeOpen(false)
      await load({ silent: true })
    } catch (deleteError) {
      toast.error(messageFrom(deleteError, 'Could not delete saved resume.'))
    } finally {
      setBusyResume(false)
    }
  }

  const handleDeleteAccount = async () => {
    setBusyDelete(true)
    try {
      await profileAPI.deleteAccount()
      window.location.assign('/')
    } catch (deleteError) {
      toast.error(messageFrom(deleteError, 'Could not delete account.'))
      setBusyDelete(false)
    }
  }

  return (
    <div className="min-h-dvh">
      <AppHeader />

      {loading ? (
        <div className="mx-auto max-w-6xl space-y-5 px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-6 sm:pt-8 lg:pb-16" aria-busy="true" aria-label="Loading profile">
          <Skeleton className="h-52 rounded-3xl" />
          <div className="grid grid-cols-1 gap-4 xs:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
          </div>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <Skeleton className="h-72 rounded-3xl lg:col-span-2" />
            <Skeleton className="h-72 rounded-3xl" />
          </div>
        </div>
      ) : error && !data ? (
        <div className="mx-auto max-w-lg px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-16 text-center sm:pt-24 lg:pb-24">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-rose-400/25 bg-rose-400/10">
            <AlertCircle className="h-8 w-8 text-rose-300" aria-hidden />
          </div>
          <h1 className="break-words-safe font-display text-2xl font-semibold text-ink">Profile unavailable</h1>
          <p className="mt-2 break-words-safe text-sm text-ink-muted">{error}</p>
          <Button className="mt-6" onClick={() => load()}>
            <RefreshCw className="h-4 w-4 shrink-0" aria-hidden /> Try again
          </Button>
        </div>
      ) : (
        <main className="mx-auto max-w-6xl space-y-5 px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-6 sm:pt-8 lg:pb-16">
          {/* Hero */}
          <motion.section
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduce ? 0 : 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="card relative overflow-hidden"
            aria-labelledby="profile-title"
          >
            <div className="relative h-28 overflow-hidden sm:h-36">
              <div aria-hidden className="absolute inset-0 bg-[linear-gradient(115deg,rgba(124,92,255,.55),rgba(34,211,238,.28)_48%,rgba(244,114,182,.35))]" />
              <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_10%,rgba(255,255,255,.28),transparent_55%)]" />
              <div aria-hidden className="absolute inset-0 opacity-40 [background-image:linear-gradient(rgba(255,255,255,.12)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.12)_1px,transparent_1px)] [background-size:28px_28px]" />
              <div className="absolute right-3 top-3 flex max-w-[calc(100%-1.5rem)] flex-wrap justify-end gap-2 sm:right-4 sm:top-4">
                <Button size="sm" variant="secondary" onClick={() => setEditing(true)} className="min-h-11">
                  <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden /> Edit profile
                </Button>
                <Button size="sm" variant="ghost" onClick={handleLogout} aria-label="Log out" className="min-h-11 min-w-11 !px-2.5">
                  <LogOut className="h-4 w-4" aria-hidden />
                </Button>
              </div>
            </div>

            <div className="relative px-4 pb-6 xs:px-5 sm:px-6">
              <div className="-mt-12 flex min-w-0 flex-col gap-4 sm:-mt-14 lg:flex-row lg:items-end">
                <Avatar
                  avatar={profileUser?.avatar}
                  name={profileUser?.name}
                  size="xl"
                  className="drop-shadow-[0_18px_28px_rgba(7,10,18,.6)]"
                  online={streak.activeToday}
                />

                <div className="min-w-0 flex-1 lg:pb-1">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <h1 id="profile-title" className="min-w-0 max-w-full break-words-safe font-display text-xl font-semibold tracking-tight text-ink xs:text-2xl sm:text-3xl">
                      {profileUser?.name || 'Candidate'}
                    </h1>
                    <BadgeCheck className="h-5 w-5 shrink-0 text-violet-300" aria-label="Verified account" />
                    {profileUser?.targetRole && <Badge tone="violet" className="max-w-full break-words-safe">{profileUser.targetRole}</Badge>}
                  </div>

                  <p className="mt-2 max-w-2xl break-words-safe text-sm leading-relaxed text-ink-muted">
                    {profileUser?.bio || 'Add a short bio so MockAI knows the role you are aiming for.'}
                  </p>

                  <div className="mt-3 flex min-w-0 flex-wrap items-center gap-1.5">
                    {profileUser?.email && (
                      <span className="inline-flex min-h-9 max-w-full items-center gap-1.5 break-words-safe rounded-lg border border-white/[0.07] bg-white/[0.03] px-2.5 py-1 text-[11px] font-medium text-ink-muted">
                        <Mail className="h-3 w-3 shrink-0" aria-hidden /> <span className="min-w-0 break-words-safe">{profileUser.email}</span>
                      </span>
                    )}
                    {profileUser?.mobile && (
                      <span className="inline-flex min-h-9 max-w-full items-center gap-1.5 break-words-safe rounded-lg border border-white/[0.07] bg-white/[0.03] px-2.5 py-1 text-[11px] font-medium text-ink-muted">
                        <Smartphone className="h-3 w-3 shrink-0" aria-hidden /> <span className="min-w-0 break-words-safe">{profileUser.mobile}</span>
                      </span>
                    )}
                    <span className="inline-flex min-h-9 max-w-full items-center gap-1.5 break-words-safe rounded-lg border border-lime-400/20 bg-lime-400/[0.07] px-2.5 py-1 text-[11px] font-semibold text-lime-300">
                      <Sparkles className="h-3 w-3 shrink-0" aria-hidden /> <span className="min-w-0 break-words-safe">Member since {formatDate(profileUser?.createdAt)}</span>
                    </span>
                  </div>

                  {LINK_META.some(({ key }) => profileUser?.links?.[key]) && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {LINK_META.map(({ key, label, icon: Icon }) => {
                        const url = profileUser?.links?.[key]
                        if (!url) return null
                        return (
                          <a
                            key={key}
                            href={url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex min-h-11 max-w-full items-center gap-1.5 break-words-safe rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs font-semibold text-ink-muted transition hover:border-violet-400/40 hover:text-ink"
                          >
                            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden /> {label}
                            <ExternalLink className="h-2.5 w-2.5 shrink-0 opacity-60" aria-hidden />
                          </a>
                        )
                      })}
                    </div>
                  )}
                </div>

                <div className="flex min-w-0 flex-col gap-2 xs:flex-row xs:flex-wrap lg:pb-1">
                  <Button onClick={() => navigate('/upload')} className="w-full xs:w-auto">
                    <Plus className="h-4 w-4 shrink-0" aria-hidden /> New interview
                  </Button>
                  <Button variant="secondary" onClick={() => navigate('/history')} className="w-full xs:w-auto">
                    <Calendar className="h-4 w-4 shrink-0" aria-hidden /> History
                  </Button>
                  <Button variant="secondary" onClick={() => navigate('/voice-interview')} className="w-full xs:w-auto">
                    <Mic className="h-4 w-4 shrink-0" aria-hidden /> Voice interview
                  </Button>
                </div>
              </div>
            </div>
          </motion.section>

          {/* Stats */}
          <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4" aria-label="Career statistics">
            <StatCard icon={Target} label="Interviews" value={stats.totalTests} hint="Completed & evaluated" tone="violet" delay={0} />
            <StatCard icon={TrendingUp} label="Average" value={`${stats.averageScore}%`} hint="Across all attempts" tone="cyan" delay={0.05} />
            <StatCard icon={Trophy} label="Best score" value={`${stats.bestScore}%`} hint="Personal record" tone="amber" delay={0.1} />
            <StatCard icon={Flame} label="Streak" value={`${streak.current}d`} hint={streak.activeToday ? 'Active today' : 'Take a test to keep it alive'} tone="lime" delay={0.15} />
          </section>

          {/* Weekly goal + recommendation */}
          <section className="grid gap-5 lg:grid-cols-3">
            <SectionCard
              title="Weekly goal"
              subtitle="Show up consistently — reps compound."
              icon={Crosshair}
              delay={0.05}
              id="weekly-goal-title"
            >
              <div className="flex flex-wrap items-end justify-between gap-3">
                <p className="break-words-safe font-display text-3xl font-semibold leading-none text-ink">
                  {weeklyGoal.completed}
                  <span className="text-lg text-ink-muted">/{weeklyGoal.goal}</span>
                </p>
                <span className={cx('shrink-0 font-mono text-sm font-bold', TONE_TEXT[weeklyTone])}>{weeklyGoal.percent}%</span>
              </div>
              <ProgressBar value={weeklyGoal.percent} tone={weeklyTone} size="lg" className="mt-3" label="Weekly progress" />
              <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-2xl border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-[11px]">
                <span className="flex min-w-0 items-center gap-1.5 break-words-safe font-medium text-ink-muted">
                  <Flame className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden /> Longest streak
                </span>
                <span className="shrink-0 break-words-safe font-mono font-bold text-ink">{streak.longest} {streak.longest === 1 ? 'day' : 'days'}</span>
              </div>
              {weeklyGoal.percent >= 100 ? (
                <p className="mt-3 flex min-w-0 items-start gap-1.5 break-words-safe text-[11px] font-semibold text-lime-300">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden /> Goal smashed this week
                </p>
              ) : (
                <p className="mt-3 break-words-safe text-[11px] text-ink-muted">
                  {Math.max(0, weeklyGoal.goal - weeklyGoal.completed)} more to hit this week&apos;s target.
                </p>
              )}
            </SectionCard>

            <SectionCard
              title="Recommended next round"
              subtitle={recommended.reason}
              icon={Sparkles}
              delay={0.1}
              id="recommended-title"
              className="lg:col-span-2"
              action={<Badge tone="violet">{recommended.level} level</Badge>}
            >
              <div className="flex min-w-0 flex-col gap-4 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="break-words-safe text-[10px] font-bold uppercase tracking-[0.16em] text-ink-muted">Focus skill</p>
                  <p className="mt-1 break-words-safe font-display text-xl font-semibold text-ink">{recommended.skill}</p>
                  {weakTopics[0] && (
                    <p className="mt-1 break-words-safe text-xs text-ink-muted">
                      Currently at <span className={cx('font-semibold', TONE_TEXT[scoreTone(weakTopics[0].percentage)])}>{weakTopics[0].percentage}%</span> — a focused retest will move it fastest.
                    </p>
                  )}
                </div>
                <Button onClick={() => navigate('/upload')} className="w-full shrink-0 sm:w-auto">
                  Practice now <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
                </Button>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-2 xs:grid-cols-3">
                <Link to="/ats" className="group flex min-h-11 min-w-0 items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2 text-xs font-semibold text-ink-muted transition hover:border-cyan-400/35 hover:text-ink">
                  <FileText className="h-3.5 w-3.5 shrink-0 text-cyan-300" aria-hidden /> <span className="min-w-0 break-words-safe">ATS check</span>
                  <ChevronRight className="ml-auto h-3 w-3 shrink-0 opacity-50 transition group-hover:translate-x-0.5" aria-hidden />
                </Link>
                <Link to="/practice" className="group flex min-h-11 min-w-0 items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2 text-xs font-semibold text-ink-muted transition hover:border-violet-400/35 hover:text-ink">
                  <Target className="h-3.5 w-3.5 shrink-0 text-violet-300" aria-hidden /> <span className="min-w-0 break-words-safe">Practice</span>
                  <ChevronRight className="ml-auto h-3 w-3 shrink-0 opacity-50 transition group-hover:translate-x-0.5" aria-hidden />
                </Link>
                <Link to="/history" className="group flex min-h-11 min-w-0 items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2 text-xs font-semibold text-ink-muted transition hover:border-lime-400/35 hover:text-ink">
                  <Calendar className="h-3.5 w-3.5 shrink-0 text-lime-300" aria-hidden /> <span className="min-w-0 break-words-safe">History</span>
                  <ChevronRight className="ml-auto h-3 w-3 shrink-0 opacity-50 transition group-hover:translate-x-0.5" aria-hidden />
                </Link>
              </div>
            </SectionCard>
          </section>

          {/* Progress + details */}
          <section className="grid gap-5 lg:grid-cols-3">
            <div className="min-w-0 lg:col-span-2">
              {chartData.length ? (
                <ProgressLine
                  data={chartData}
                  title="Score progress"
                  subtitle={`Your last ${chartData.length} evaluated ${chartData.length === 1 ? 'interview' : 'interviews'}`}
                  height={260}
                />
              ) : (
                <SectionCard title="Score progress" subtitle="Finish an interview to plot your first score." icon={BarChart3} id="progress-empty-title" className="h-full">
                  <EmptyState
                    icon={TrendingUp}
                    title="Your progress chart is waiting"
                    description="Each evaluated round adds a data point. Start with a quick 10-question set."
                    action={<Button onClick={() => navigate('/upload')}>Start an interview</Button>}
                    className="py-8"
                  />
                </SectionCard>
              )}
            </div>

            <SectionCard title="Profile details" subtitle="Your career context powers better recommendations." icon={BookOpen} delay={0.05} id="details-title" className="h-full">
              <div className="space-y-3.5">
                {[
                  { icon: Briefcase, label: 'Experience', value: profileUser?.experience || 'Not set' },
                  { icon: GraduationCap, label: 'Education', value: profileUser?.education || 'Not set' },
                  { icon: Target, label: 'Target role', value: profileUser?.targetRole || 'Not set' },
                  { icon: Trophy, label: 'Badges earned', value: `${stats.totalBadges} total` },
                ].map(({ icon: Icon, label, value }) => (
                  <div key={label} className="flex min-w-0 gap-3">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.03]">
                      <Icon className="h-3.5 w-3.5 text-ink-muted" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="break-words-safe text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">{label}</p>
                      <p className="break-words-safe text-sm text-ink">{value}</p>
                    </div>
                  </div>
                ))}
              </div>
              <Button variant="secondary" fullWidth className="mt-5" onClick={() => setEditing(true)}>
                <Pencil className="h-4 w-4" /> Edit details
              </Button>
            </SectionCard>
          </section>

          {/* Skills + weak topics */}
          <section className="grid gap-5 lg:grid-cols-2">
            <SectionCard title="Skill-wise progress" subtitle="Based on every evaluated answer." icon={TrendingUp} delay={0.05} id="skills-progress-title">
              {skillProgress.length ? (
                <div className="space-y-3.5">
                  {skillProgress.slice(0, 8).map(item => {
                    const tone = scoreTone(item.percentage)
                    return (
                      <div key={item.skill}>
                        <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                          <span className="flex min-w-0 items-center gap-1.5">
                            <span className="min-w-0 break-words-safe font-medium text-ink">{item.skill}</span>
                            {item.percentage >= 80 && <Sparkles className="h-3 w-3 shrink-0 text-lime-300" aria-hidden />}
                          </span>
                          <span className={cx('shrink-0 font-mono text-xs font-bold', TONE_TEXT[tone])}>{item.percentage}%</span>
                        </div>
                        <ProgressBar value={item.percentage} tone={tone} size="sm" label={`${item.skill} progress`} />
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="rounded-2xl border border-dashed border-white/10 px-4 py-8 text-center text-sm text-ink-muted">
                  No skill data yet. Complete an interview to see progress.
                </p>
              )}
            </SectionCard>

            <SectionCard title="Weak topics" subtitle="Focus here for the biggest improvement." icon={AlertCircle} delay={0.1} id="weak-topics-title">
              {weakTopics.length ? (
                <div className="space-y-2.5">
                  {weakTopics.map(item => {
                    const tone = scoreTone(item.percentage)
                    return (
                      <div key={item.skill} className="flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] px-3 py-2.5">
                        <div className="min-w-0 flex-1">
                          <p className="break-words-safe text-sm font-semibold text-ink">{item.skill}</p>
                          <p className="break-words-safe text-[11px] text-ink-muted">{item.correct}/{item.total} correct · {item.attempts} {item.attempts === 1 ? 'round' : 'rounds'}</p>
                        </div>
                        <span className={cx('shrink-0 font-mono text-sm font-bold', TONE_TEXT[tone])}>{item.percentage}%</span>
                      </div>
                    )
                  })}
                  <Button variant="ghost" fullWidth className="mt-1 whitespace-normal" onClick={() => navigate('/practice')}>
                    <Target className="h-4 w-4 shrink-0" aria-hidden /> Practice weak areas <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
                  </Button>
                </div>
              ) : (
                <p className="rounded-2xl border border-dashed border-white/10 px-4 py-8 text-center text-sm text-ink-muted">
                  No weak topics yet — take a test to generate insights.
                </p>
              )}
            </SectionCard>
          </section>

          {/* Saved resume + skills */}
          <section className="grid gap-5 lg:grid-cols-3">
            <SectionCard
              title="Saved resume"
              subtitle="Stored in your account for instant reuse."
              icon={FileText}
              delay={0.05}
              id="saved-resume-title"
              className="lg:col-span-2"
              action={(
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to="/ats"
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-cyan-400/25 bg-cyan-400/10 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition hover:border-cyan-400/50"
                  >
                    ATS checker <ArrowRight className="h-3 w-3 shrink-0" aria-hidden />
                  </Link>
                  {savedResume && (
                    <button
                      type="button"
                      onClick={() => setDeleteResumeOpen(true)}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-rose-400/20 bg-rose-400/[0.06] px-3 py-1.5 text-xs font-semibold text-rose-300 transition hover:border-rose-400/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
                    >
                      <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden /> Delete
                    </button>
                  )}
                </div>
              )}
            >
              {savedResume ? (
                <div className="min-w-0 space-y-4">
                  <div className="flex min-w-0 flex-wrap gap-2 text-xs">
                    <span className="inline-flex min-h-9 max-w-full items-center gap-1.5 break-words-safe rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-1.5 font-semibold text-ink-muted">
                      <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden /> <span className="min-w-0 break-words-safe">{savedResume.fileName || 'resume'}</span>
                    </span>
                    {savedResume.uploadedAt && (
                      <span className="inline-flex min-h-9 max-w-full items-center break-words-safe rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-1.5 font-semibold text-ink-muted">
                        Saved {formatDate(savedResume.uploadedAt)}
                      </span>
                    )}
                    {savedResume.projects > 0 && (
                      <span className="inline-flex min-h-9 max-w-full items-center break-words-safe rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-1.5 font-semibold text-ink-muted">
                        {savedResume.projects} {savedResume.projects === 1 ? 'project' : 'projects'}
                      </span>
                    )}
                  </div>
                  <p className="break-words-safe text-sm leading-relaxed text-ink-muted">
                    {savedResume.summary || 'No summary saved.'}
                  </p>
                  {savedResume.skills?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {savedResume.skills.slice(0, 14).map(skill => (
                        <Chip key={skill} tone="accent">{skill}</Chip>
                      ))}
                      {savedResume.skills.length > 14 && <Chip tone="neutral">+{savedResume.skills.length - 14}</Chip>}
                    </div>
                  )}
                </div>
              ) : (
                <EmptyState
                  icon={FileText}
                  title="No saved resume yet"
                  description="Upload and parse a resume, then save it to your profile for one-click interview setup."
                  action={<Button onClick={() => navigate('/upload')}>Upload resume</Button>}
                  className="py-8"
                />
              )}
            </SectionCard>

            <SectionCard
              title="Skills"
              subtitle="Used to personalise your interviews."
              icon={Sparkles}
              delay={0.1}
              id="profile-skills-title"
              action={<Badge tone="neutral">{profileUser?.skills?.length || 0}</Badge>}
            >
              {profileUser?.skills?.length ? (
                <div className="flex min-w-0 flex-wrap gap-1.5">
                  {profileUser.skills.map(skill => <Chip key={skill} tone="accent" className="max-w-full break-words-safe">{skill}</Chip>)}
                </div>
              ) : (
                <p className="rounded-2xl border border-dashed border-white/10 px-4 py-8 text-center text-sm text-ink-muted">
                  No skills added yet.
                </p>
              )}
              <Button variant="secondary" fullWidth className="mt-4" onClick={() => setEditing(true)}>
                <Plus className="h-4 w-4" /> Add skills
              </Button>
            </SectionCard>
          </section>

          {/* Badges */}
          <SectionCard
            title="Badge collection"
            subtitle="Sticker badges earned across your interviews."
            icon={Trophy}
            delay={0.05}
            id="badge-collection-title"
            action={<Badge tone="amber" icon={Zap}>{badges.length} unique</Badge>}
          >
            {badges.length ? (
              <div className="grid grid-cols-1 gap-4 pt-1 min-[420px]:grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {badges.map((badge, index) => (
                  <StickerBadge key={`${badge.kind || badge.title || 'badge'}-${index}`} badge={badge} index={index} size={92} />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={Trophy}
                title="No badges yet"
                description="Score 80%+ or ace a category to unlock your first sticker."
                tone="amber"
                className="py-8"
              />
            )}
          </SectionCard>

          {/* Recent interviews */}
          <SectionCard
            title="Recent interviews"
            subtitle="Jump back into your latest debriefs."
            icon={Calendar}
            delay={0.05}
            id="recent-title"
            action={(
              <Link to="/history" className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-violet-300 transition hover:text-violet-200">
                View all <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
              </Link>
            )}
          >
            {recent.length ? (
              <div className="space-y-2">
                {recent.map(item => {
                  const tone = scoreTone(item.score)
                  return (
                    <Link
                      key={item.id}
                      to={item.hasReport ? `/results/${item.id}` : '/history'}
                      className="group flex min-h-11 min-w-0 items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3.5 transition hover:border-violet-400/35 hover:bg-white/[0.04]"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="break-words-safe text-sm font-semibold text-ink">
                          {item.stacks?.join(' + ') || 'Interview'}
                        </p>
                        <p className="mt-0.5 break-words-safe text-[11px] text-ink-muted">
                          {formatDate(item.date)} · {item.questionCount} questions · {item.level} level
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className={cx('font-mono text-sm font-bold', TONE_TEXT[tone])}>
                          {item.score != null ? `${item.score}%` : '—'}
                        </span>
                        <ChevronRight className="h-4 w-4 text-ink-muted transition group-hover:translate-x-0.5" aria-hidden />
                      </div>
                    </Link>
                  )
                })}
              </div>
            ) : (
              <p className="rounded-2xl border border-dashed border-white/10 px-4 py-10 text-center text-sm text-ink-muted">
                No interviews yet — your first result will appear here.
              </p>
            )}
          </SectionCard>

          {/* Account */}
          <section className="card min-w-0 border-rose-400/15 p-4 xs:p-5 sm:p-6" aria-labelledby="account-title">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <h2 id="account-title" className="flex flex-wrap items-center gap-2 break-words-safe font-display text-base font-semibold text-ink">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-rose-300" aria-hidden /> Account
                </h2>
                <p className="mt-1 max-w-xl break-words-safe text-xs leading-relaxed text-ink-muted">
                  Deleting your account permanently removes your interviews, reports, badges and saved resume. This cannot be undone.
                </p>
              </div>
              <Button variant="danger" onClick={() => setDeleteAccountOpen(true)} className="w-full shrink-0 sm:w-auto">
                <Trash2 className="h-4 w-4 shrink-0" aria-hidden /> Delete account
              </Button>
            </div>
          </section>
        </main>
      )}

      {!loading && <Footer />}

      <AnimatePresence>
        {editing && (
          <EditProfileModal
            user={profileUser}
            onClose={() => setEditing(false)}
            onSave={async (updates) => {
              await updateProfile(updates)
              await load({ silent: true })
              setEditing(false)
              toast.success('Profile updated.', { title: 'Saved' })
            }}
          />
        )}
      </AnimatePresence>

      <Modal
        open={deleteResumeOpen}
        onClose={() => { if (!busyResume) setDeleteResumeOpen(false) }}
        title="Delete saved resume?"
        description="Your profile keeps its skills and stats. You can upload a new resume anytime."
        size="sm"
        footer={(
          <>
            <Button variant="ghost" onClick={() => setDeleteResumeOpen(false)} disabled={busyResume}>Cancel</Button>
            <Button variant="danger" onClick={handleDeleteResume} loading={busyResume}>
              {!busyResume && <Trash2 className="h-4 w-4" />} {busyResume ? 'Deleting…' : 'Delete resume'}
            </Button>
          </>
        )}
      >
        <p className="break-words-safe text-sm leading-relaxed text-ink-muted">
          The saved resume
          {savedResume?.fileName ? <span className="break-words-safe font-semibold text-ink"> {savedResume.fileName} </span> : ' '}
          will be removed from your account.
        </p>
      </Modal>

      <DeleteAccountModal
        open={deleteAccountOpen}
        busy={busyDelete}
        onClose={() => { if (!busyDelete) setDeleteAccountOpen(false) }}
        onConfirm={handleDeleteAccount}
      />
    </div>
  )
}

function DeleteAccountModal({ open, busy, onClose, onConfirm }) {
  const [typed, setTyped] = useState('')

  useEffect(() => { if (!open) setTyped('') }, [open])

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Delete your account?"
      description="This permanently deletes all interviews, reports, badges and your saved resume."
      size="sm"
      closeOnBackdrop={!busy}
      footer={(
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button variant="danger" onClick={onConfirm} loading={busy} disabled={typed !== 'DELETE' || busy}>
            {!busy && <Trash2 className="h-4 w-4" />} {busy ? 'Deleting…' : 'Delete forever'}
          </Button>
        </>
      )}
    >
      <Input
        label="Type DELETE to confirm"
        value={typed}
        onChange={event => setTyped(event.target.value)}
        autoComplete="off"
        spellCheck={false}
        placeholder="DELETE"
        disabled={busy}
        hint="This action cannot be undone."
      />
    </Modal>
  )
}

function EditProfileModal({ user, onClose, onSave }) {
  const reduce = useReducedMotion()
  const [name, setName] = useState(user?.name || '')
  const [avatar, setAvatar] = useState(user?.avatar || '🧑‍💻')
  const [avatarUrl, setAvatarUrl] = useState(typeof user?.avatar === 'string' && /^https?:/i.test(user.avatar) ? user.avatar : '')
  const [skills, setSkills] = useState(user?.skills || [])
  const [newSkill, setNewSkill] = useState('')
  const [bio, setBio] = useState(user?.bio || '')
  const [education, setEducation] = useState(user?.education || '')
  const [experience, setExperience] = useState(user?.experience || '')
  const [targetRole, setTargetRole] = useState(user?.targetRole || '')
  const [github, setGithub] = useState(user?.links?.github || '')
  const [linkedin, setLinkedin] = useState(user?.links?.linkedin || '')
  const [portfolio, setPortfolio] = useState(user?.links?.portfolio || '')
  const [weeklyGoal, setWeeklyGoal] = useState(Number(user?.weeklyGoal) || 3)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const addSkill = () => {
    const value = newSkill.trim()
    if (!value) return
    if (skills.some(skill => skill.toLowerCase() === value.toLowerCase())) {
      setNewSkill('')
      return
    }
    setSkills(previous => [...previous, value].slice(0, 30))
    setNewSkill('')
  }

  const submit = async (event) => {
    event.preventDefault()
    if (!name.trim()) { setError('Please enter your name.'); return }
    if (!Number.isInteger(weeklyGoal) || weeklyGoal < 1 || weeklyGoal > 20) {
      setError('Weekly goal must be between 1 and 20.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await onSave({
        name: name.trim(),
        avatar: avatar.trim() || '🧑‍💻',
        skills,
        bio: bio.trim(),
        education: education.trim(),
        experience: experience.trim(),
        targetRole: targetRole.trim(),
        weeklyGoal,
        links: { github: github.trim(), linkedin: linkedin.trim(), portfolio: portfolio.trim() },
      })
    } catch (saveError) {
      setError(messageFrom(saveError, 'Could not save your profile. Please try again.'))
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Edit profile"
      description="Keep your context current so recommendations stay sharp."
      size="lg"
      footer={(
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button type="submit" form="edit-profile-form" loading={saving}>
            {!saving && <Check className="h-4 w-4" />} {saving ? 'Saving…' : 'Save changes'}
          </Button>
        </>
      )}
    >
      <motion.form
        id="edit-profile-form"
        onSubmit={submit}
        initial={reduce ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-5"
      >
        <div>
          <p className="mb-2 break-words-safe text-sm font-semibold text-ink">Avatar</p>
          <div className="flex min-w-0 flex-col gap-4 xs:flex-row xs:items-center">
            <Avatar avatar={avatar} name={name || 'Candidate'} size="lg" />
            <div className="flex min-w-0 flex-1 flex-wrap gap-1.5">
              {AVATAR_CHOICES.map(choice => (
                <button
                  key={choice}
                  type="button"
                  onClick={() => { setAvatar(choice); setAvatarUrl('') }}
                  aria-pressed={avatar === choice}
                  aria-label={`Use ${choice} avatar`}
                  className={cx(
                    'flex h-11 w-11 items-center justify-center rounded-xl border text-lg transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
                    avatar === choice
                      ? 'border-violet-400/60 bg-violet-400/15 ring-1 ring-violet-400/40'
                      : 'border-white/10 bg-white/[0.03] hover:border-violet-400/30',
                  )}
                >
                  {choice}
                </button>
              ))}
            </div>
          </div>
          <Input
            className="mt-3"
            label="Or image URL"
            value={avatarUrl}
            onChange={event => {
              setAvatarUrl(event.target.value)
              if (event.target.value.trim()) setAvatar(event.target.value.trim())
            }}
            placeholder="https://…"
            inputMode="url"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Name" value={name} onChange={event => setName(event.target.value)} maxLength={80} required />
          <Input
            label="Target role"
            value={targetRole}
            onChange={event => setTargetRole(event.target.value)}
            maxLength={120}
            placeholder="e.g. Frontend Developer"
          />
        </div>

        <Textarea
          label="Bio"
          value={bio}
          onChange={event => setBio(event.target.value)}
          maxLength={500}
          rows={3}
          placeholder="What are you learning and aiming for?"
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Education"
            value={education}
            onChange={event => setEducation(event.target.value)}
            maxLength={200}
            placeholder="Degree, school"
          />
          <Input
            label="Experience"
            value={experience}
            onChange={event => setExperience(event.target.value)}
            maxLength={120}
            placeholder="e.g. 2 years / Fresher"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Input label="GitHub" value={github} onChange={event => setGithub(event.target.value)} placeholder="https://github.com/…" inputMode="url" />
          <Input label="LinkedIn" value={linkedin} onChange={event => setLinkedin(event.target.value)} placeholder="https://linkedin.com/in/…" inputMode="url" />
          <Input label="Portfolio" value={portfolio} onChange={event => setPortfolio(event.target.value)} placeholder="https://…" inputMode="url" />
        </div>

        <Slider
          id="weekly-goal"
          label="Weekly goal"
          value={weeklyGoal}
          min={1}
          max={20}
          step={1}
          onChange={setWeeklyGoal}
          formatValue={value => `${value} ${value === 1 ? 'interview' : 'interviews'} / week`}
          hint="A realistic cadence keeps streaks alive."
        />

        <div className="min-w-0">
          <p className="mb-2 break-words-safe text-sm font-semibold text-ink">Skills</p>
          <div className="flex min-w-0 flex-wrap gap-1.5">
            {skills.map(skill => (
              <Chip key={skill} tone="accent" className="max-w-full break-words-safe" onRemove={() => setSkills(previous => previous.filter(item => item !== skill))} removeLabel={`Remove ${skill}`}>
                {skill}
              </Chip>
            ))}
            {!skills.length && <p className="break-words-safe text-xs text-ink-muted">Add the technologies you want to be tested on.</p>}
          </div>
          <div className="mt-2 flex min-w-0 items-start gap-2">
            <div className="min-w-0 flex-1">
              <Input
                value={newSkill}
                onChange={event => setNewSkill(event.target.value)}
                onKeyDown={event => {
                  if (event.key === 'Enter') { event.preventDefault(); addSkill() }
                }}
                placeholder="e.g. React"
                aria-label="Add a skill"
              />
            </div>
            <Button variant="secondary" onClick={addSkill} className="shrink-0" disabled={!newSkill.trim()}>
              <Plus className="h-4 w-4" /> Add
            </Button>
          </div>
        </div>

        {error && (
          <p role="alert" className="flex min-w-0 items-start gap-1.5 break-words-safe rounded-xl border border-rose-400/20 bg-rose-400/[0.06] px-3 py-2 text-sm font-medium text-rose-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> <span className="min-w-0 break-words-safe">{error}</span>
          </p>
        )}
      </motion.form>
    </Modal>
  )
}
