import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import {
  AlertCircle, BadgeCheck, BarChart3, Calendar, Check, LogOut, Mail,
  Pencil, Plus, RefreshCw, Smartphone, Sparkles, Target, TrendingUp, Trophy, X,
  Github, Linkedin, Globe, BookOpen, Briefcase, GraduationCap, Flame, Trash2,
  FileText, ShieldCheck, ArrowRight, Crosshair
} from 'lucide-react'
import AppHeader from '../components/AppHeader'
import Avatar from '../components/Avatar'
import StickerBadge from '../components/StickerBadge'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { messageFrom, profileAPI } from '../services/api'

const AVATAR_CHOICES = ['🧑‍💻', '👩‍💻', '🦊', '🚀', '🐼', '🦉', '🐙', '⚡', '🎯', '🌟', '🧠', '🔥']

const formatDate = (value) => {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

const StatCard = ({ icon: Icon, label, value, hint, tone }) => (
  <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card p-5 relative overflow-hidden group">
    <div className={`absolute -top-8 -right-8 w-24 h-24 rounded-full blur-2xl opacity-60 ${tone}`} />
    <div className="relative">
      <div className="flex items-center justify-between mb-3">
        <p className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400 dark:text-slate-500">{label}</p>
        <Icon className="w-4 h-4 text-slate-400 dark:text-slate-500" />
      </div>
      <p className="text-3xl font-black text-slate-900 dark:text-white leading-none">{value}</p>
      <p className="text-xs text-slate-400 dark:text-slate-500 mt-2 font-medium">{hint}</p>
    </div>
  </motion.div>
)

const Skeleton = () => (
  <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
    <div className="skeleton h-48 rounded-3xl" />
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {[0, 1, 2, 3].map(item => <div key={item} className="skeleton h-32 rounded-2xl" />)}
    </div>
    <div className="grid lg:grid-cols-3 gap-6">
      <div className="skeleton h-80 rounded-2xl lg:col-span-2" />
      <div className="skeleton h-80 rounded-2xl" />
    </div>
  </div>
)

const linkMeta = [
  { key: 'github', label: 'GitHub', icon: Github },
  { key: 'linkedin', label: 'LinkedIn', icon: Linkedin },
  { key: 'portfolio', label: 'Portfolio', icon: Globe },
]

export default function Profile() {
  const { user, updateProfile, logout } = useAuth()
  const { theme } = useTheme()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(false)
  const [busyResume, setBusyResume] = useState(false)
  const [busyDelete, setBusyDelete] = useState(false)
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await profileAPI.get()
      setData(response.data)
    } catch (loadError) {
      setError(messageFrom(loadError, 'Could not load your profile. Please try again.'))
    } finally {
      setLoading(false)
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
  const recommended = data?.recommended || { skill: 'JavaScript', reason: 'Take a quick test to build your baseline.', level: 'junior' }

  const chartData = useMemo(() => progress.map(point => ({ label: `#${point.index}`, date: formatDate(point.date), score: point.score })), [progress])

  const handleLogout = async () => { await logout(); window.location.assign('/') }

  const handleDeleteResume = async () => {
    if (!window.confirm('Delete your saved resume from your profile?')) return
    setBusyResume(true)
    try {
      await profileAPI.deleteResume()
      setNotice('Saved resume deleted.')
      await load()
    } catch (e) {
      setError(messageFrom(e, 'Could not delete saved resume.'))
    } finally {
      setBusyResume(false)
      setTimeout(() => setNotice(''), 2500)
    }
  }

  const handleDeleteAccount = async () => {
    const ok = window.confirm('Delete your account and all interview data? This cannot be undone.')
    if (!ok) return
    const typed = window.prompt('Type DELETE to confirm account deletion:')
    if (typed !== 'DELETE') return
    setBusyDelete(true)
    try {
      await profileAPI.deleteAccount()
      window.location.assign('/')
    } catch (e) {
      setError(messageFrom(e, 'Could not delete account.'))
      setBusyDelete(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors">
      <AppHeader title="Profile" />

      {loading ? <Skeleton /> : error && !data ? (
        <div className="max-w-xl mx-auto px-4 py-24 text-center">
          <div className="w-16 h-16 rounded-2xl bg-red-50 dark:bg-red-900/20 flex items-center justify-center mx-auto mb-5">
            <AlertCircle className="w-8 h-8 text-red-500" />
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white mb-2">Profile unavailable</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">{error}</p>
          <button onClick={load} className="btn-primary inline-flex items-center gap-2"><RefreshCw className="w-4 h-4" /> Try again</button>
        </div>
      ) : (
        <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
          {notice && <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-900/40 px-4 py-3 text-sm font-semibold text-emerald-700 dark:text-emerald-300">{notice}</div>}
          {error && <div className="rounded-2xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/40 px-4 py-3 text-sm font-semibold text-red-700 dark:text-red-300">{error}</div>}

          <motion.section initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="card overflow-hidden border-transparent">
            <div className="h-28 bg-gradient-to-r from-primary-600 via-indigo-600 to-violet-600 relative">
              <div className="absolute inset-0 opacity-25 bg-mesh-gradient" />
              <div className="absolute right-4 top-4 flex gap-2">
                <button onClick={() => setEditing(true)} className="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur text-white text-xs font-bold flex items-center gap-1.5 transition-colors">
                  <Pencil className="w-3.5 h-3.5" /> Edit profile
                </button>
              </div>
            </div>

            <div className="px-5 sm:px-6 pb-6 -mt-12 relative">
              <div className="flex flex-col lg:flex-row lg:items-end gap-4">
                <Avatar avatar={profileUser?.avatar} name={profileUser?.name} size="xl" className="ring-4 ring-white dark:ring-slate-900 shadow-xl" />
                <div className="flex-1 min-w-0 sm:pb-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-2xl font-black text-slate-900 dark:text-white truncate">{profileUser?.name || 'Candidate'}</h1>
                    <BadgeCheck className="w-5 h-5 text-primary-500" />
                    {profileUser?.targetRole && <span className="px-2.5 py-1 rounded-full bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300 text-[11px] font-black">{profileUser.targetRole}</span>}
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 max-w-3xl">{profileUser?.bio || 'Add a bio to tell MockAI what role you are aiming for.'}</p>
                  <div className="flex flex-wrap items-center gap-2 mt-3">
                    {profileUser?.email && <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300"><Mail className="w-3.5 h-3.5" /> {profileUser.email}</span>}
                    {profileUser?.mobile && <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300"><Smartphone className="w-3.5 h-3.5" /> {profileUser.mobile}</span>}
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 text-xs font-bold text-emerald-600 dark:text-emerald-400"><Sparkles className="w-3.5 h-3.5" /> Member since {formatDate(profileUser?.createdAt)}</span>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-3">
                    {linkMeta.map(({ key, label, icon: Icon }) => {
                      const url = profileUser?.links?.[key]
                      if (!url) return null
                      return <a key={key} href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300 hover:border-primary-300 hover:text-primary-600 transition-colors"><Icon className="w-3.5 h-3.5" /> {label}</a>
                    })}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 sm:pb-1">
                  <Link to="/upload" className="btn-primary text-sm py-2.5 px-4">New interview</Link>
                  <button onClick={handleLogout} className="btn-secondary text-sm py-2.5 px-3 text-red-500 dark:text-red-400 border-red-100 dark:border-red-900/40 hover:border-red-300" aria-label="Log out">
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </motion.section>

          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard icon={Target} label="Total tests" value={stats.totalTests} hint="Completed interviews" tone="bg-primary-300/40" />
            <StatCard icon={TrendingUp} label="Average score" value={`${stats.averageScore}%`} hint="Across all attempts" tone="bg-cyan-300/40" />
            <StatCard icon={Trophy} label="Best score" value={`${stats.bestScore}%`} hint="Personal record" tone="bg-amber-300/40" />
            <StatCard icon={Flame} label="Daily streak" value={`${streak.current}d`} hint={streak.activeToday ? 'Active today' : 'Take a test to keep it alive'} tone="bg-orange-300/40" />
          </section>

          <section className="grid lg:grid-cols-3 gap-6">
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card p-6">
              <h2 className="font-black text-slate-900 dark:text-white flex items-center gap-2 mb-4"><Crosshair className="w-5 h-5 text-primary-500" /> Weekly goal</h2>
              <div className="flex items-end justify-between gap-4 mb-3">
                <div>
                  <p className="text-3xl font-black text-slate-900 dark:text-white">{weeklyGoal.completed}<span className="text-slate-400 text-lg">/{weeklyGoal.goal}</span></p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">interviews completed this week</p>
                </div>
                <span className="text-sm font-black text-primary-600 dark:text-primary-400">{weeklyGoal.percent}%</span>
              </div>
              <div className="h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div className="h-full rounded-full bg-gradient-to-r from-primary-500 to-violet-500" style={{ width: `${weeklyGoal.percent}%` }} />
              </div>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-4">Longest streak: <span className="font-bold text-slate-600 dark:text-slate-300">{streak.longest} day{streak.longest === 1 ? '' : 's'}</span></p>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card p-6 lg:col-span-2">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <h2 className="font-black text-slate-900 dark:text-white flex items-center gap-2"><Sparkles className="w-5 h-5 text-violet-500" /> Recommended next test</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">{recommended.reason}</p>
                </div>
                <span className="px-3 py-1.5 rounded-full bg-violet-50 dark:bg-violet-900/20 text-violet-700 dark:text-violet-300 text-xs font-black whitespace-nowrap">{recommended.level}</span>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 p-4">
                <div>
                  <p className="text-xs font-black uppercase tracking-widest text-slate-400">Focus skill</p>
                  <p className="text-xl font-black text-slate-900 dark:text-white mt-1">{recommended.skill}</p>
                </div>
                <Link to="/upload" className="btn-primary text-sm py-2.5 px-4 inline-flex items-center gap-2 justify-center">Practice now <ArrowRight className="w-4 h-4" /></Link>
              </div>
            </motion.div>
          </section>

          <section className="grid lg:grid-cols-3 gap-6">
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card p-6 lg:col-span-2">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="font-black text-slate-900 dark:text-white flex items-center gap-2"><BarChart3 className="w-5 h-5 text-primary-500" /> Score progress</h2>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Your last {chartData.length || 0} evaluated interviews</p>
                </div>
                <span className="px-3 py-1.5 rounded-full bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400 text-xs font-black">{stats.bestScore}% best</span>
              </div>
              {chartData.length ? (
                <div className="h-64 -ml-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                      <defs>
                        <linearGradient id="profileArea" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#6366f1" stopOpacity={0.45} />
                          <stop offset="100%" stopColor="#6366f1" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#1e293b' : '#e2e8f0'} vertical={false} />
                      <XAxis dataKey="label" tick={{ fill: theme === 'dark' ? '#64748b' : '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis domain={[0, 100]} tick={{ fill: theme === 'dark' ? '#64748b' : '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} width={38} />
                      <Tooltip contentStyle={{ borderRadius: 14, border: `1px solid ${theme === 'dark' ? '#334155' : '#e2e8f0'}`, background: theme === 'dark' ? '#0f172a' : '#ffffff', color: theme === 'dark' ? '#f1f5f9' : '#0f172a', fontSize: 12, fontWeight: 600 }} formatter={(value) => [`${value}%`, 'Score']} labelFormatter={(_, payload) => payload?.[0]?.payload?.date || ''} />
                      <Area type="monotone" dataKey="score" stroke="#6366f1" strokeWidth={3} fill="url(#profileArea)" dot={{ r: 4, fill: '#6366f1', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-64 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center text-center px-6">
                  <span className="text-4xl mb-3">📈</span>
                  <p className="font-bold text-slate-700 dark:text-slate-200">Your progress chart is waiting</p>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 mb-4">Finish an interview to plot your first score.</p>
                  <Link to="/upload" className="btn-primary text-sm py-2.5 px-4">Start an interview</Link>
                </div>
              )}
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="card p-6">
              <h2 className="font-black text-slate-900 dark:text-white flex items-center gap-2 mb-1"><BookOpen className="w-5 h-5 text-violet-500" /> Profile details</h2>
              <p className="text-xs text-slate-400 dark:text-slate-500 mb-4">Your career context for better recommendations.</p>
              <div className="space-y-3 text-sm">
                <div className="flex gap-3"><Briefcase className="w-4 h-4 text-slate-400 mt-0.5" /><div><p className="text-[11px] font-black uppercase tracking-widest text-slate-400">Experience</p><p className="text-slate-700 dark:text-slate-200">{profileUser?.experience || 'Not set'}</p></div></div>
                <div className="flex gap-3"><GraduationCap className="w-4 h-4 text-slate-400 mt-0.5" /><div><p className="text-[11px] font-black uppercase tracking-widest text-slate-400">Education</p><p className="text-slate-700 dark:text-slate-200">{profileUser?.education || 'Not set'}</p></div></div>
                <div className="flex gap-3"><Target className="w-4 h-4 text-slate-400 mt-0.5" /><div><p className="text-[11px] font-black uppercase tracking-widest text-slate-400">Target role</p><p className="text-slate-700 dark:text-slate-200">{profileUser?.targetRole || 'Not set'}</p></div></div>
              </div>
              <button onClick={() => setEditing(true)} className="mt-5 w-full btn-secondary text-sm py-2.5 flex items-center justify-center gap-2"><Pencil className="w-4 h-4" /> Edit details</button>
            </motion.div>
          </section>

          <section className="grid lg:grid-cols-2 gap-6">
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card p-6">
              <h2 className="font-black text-slate-900 dark:text-white flex items-center gap-2 mb-1"><TrendingUp className="w-5 h-5 text-primary-500" /> Skill-wise progress</h2>
              <p className="text-xs text-slate-400 dark:text-slate-500 mb-4">Based on your evaluated interview answers.</p>
              {skillProgress.length ? (
                <div className="space-y-3">
                  {skillProgress.slice(0, 8).map(item => (
                    <div key={item.skill}>
                      <div className="flex items-center justify-between gap-3 text-sm mb-1.5">
                        <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">{item.skill}</span>
                        <span className={`font-black ${item.percentage >= 75 ? 'text-emerald-500' : item.percentage >= 50 ? 'text-amber-500' : 'text-red-500'}`}>{item.percentage}%</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div className={`h-full rounded-full ${item.percentage >= 75 ? 'bg-emerald-500' : item.percentage >= 50 ? 'bg-amber-500' : 'bg-red-500'}`} style={{ width: `${item.percentage}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-400 dark:text-slate-500">No skill data yet. Complete an interview to see progress.</p>
              )}
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card p-6">
              <h2 className="font-black text-slate-900 dark:text-white flex items-center gap-2 mb-1"><AlertCircle className="w-5 h-5 text-amber-500" /> Weak topics</h2>
              <p className="text-xs text-slate-400 dark:text-slate-500 mb-4">Focus here for the biggest improvement.</p>
              {weakTopics.length ? (
                <div className="space-y-3">
                  {weakTopics.map(item => (
                    <div key={item.skill} className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                      <div className="min-w-0">
                        <p className="font-bold text-slate-800 dark:text-slate-200 truncate">{item.skill}</p>
                        <p className="text-xs text-slate-400">{item.correct}/{item.total} correct</p>
                      </div>
                      <span className="text-sm font-black text-amber-600 dark:text-amber-400">{item.percentage}%</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-400 dark:text-slate-500">No weak topics yet — take a test to generate insights.</p>
              )}
            </motion.div>
          </section>

          <section className="grid lg:grid-cols-3 gap-6">
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card p-6 lg:col-span-2">
              <div className="flex items-center justify-between gap-4 mb-4">
                <div>
                  <h2 className="font-black text-slate-900 dark:text-white flex items-center gap-2"><FileText className="w-5 h-5 text-primary-500" /> Saved resume</h2>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Stored in your account for quick reuse and profile insights.</p>
                </div>
                <Link to="/ats" className="inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-primary-700 dark:text-primary-300 bg-primary-50 dark:bg-primary-900/20 border border-primary-100 dark:border-primary-900/40 hover:bg-primary-100 dark:hover:bg-primary-900/30 transition-colors">
                  ATS Checker <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                {profileUser?.savedResume && (
                  <button onClick={handleDeleteResume} disabled={busyResume} className="inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors disabled:opacity-60">
                    <Trash2 className="w-4 h-4" /> {busyResume ? 'Deleting…' : 'Delete'}
                  </button>
                )}
              </div>
              {profileUser?.savedResume ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold">{profileUser.savedResume.fileName || 'resume'}</span>
                    {profileUser.savedResume.uploadedAt && <span className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold">Saved {formatDate(profileUser.savedResume.uploadedAt)}</span>}
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{profileUser.savedResume.summary || 'No summary saved.'}</p>
                  <div className="flex flex-wrap gap-2">
                    {(profileUser.savedResume.skills || []).slice(0, 12).map(skill => (
                      <span key={skill} className="px-3 py-1.5 rounded-xl bg-primary-50 dark:bg-primary-900/20 border border-primary-100 dark:border-primary-900/50 text-primary-700 dark:text-primary-300 text-xs font-bold">{skill}</span>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800 p-6 text-center">
                  <p className="font-bold text-slate-700 dark:text-slate-200">No saved resume yet</p>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 mb-4">Upload and parse a resume, then click “Save to profile”.</p>
                  <Link to="/upload" className="btn-secondary text-sm py-2.5 px-4 inline-flex items-center gap-2"><FileText className="w-4 h-4" /> Upload resume</Link>
                </div>
              )}
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card p-6">
              <h2 className="font-black text-slate-900 dark:text-white flex items-center gap-2 mb-1"><Sparkles className="w-5 h-5 text-violet-500" /> Skills</h2>
              <p className="text-xs text-slate-400 dark:text-slate-500 mb-4">Used to personalise your interviews.</p>
              <div className="flex flex-wrap gap-2">
                {(profileUser?.skills || []).length ? (profileUser.skills).map(skill => (
                  <span key={skill} className="px-3 py-1.5 rounded-xl bg-primary-50 dark:bg-primary-900/20 border border-primary-100 dark:border-primary-900/50 text-primary-700 dark:text-primary-300 text-xs font-bold">{skill}</span>
                )) : <p className="text-sm text-slate-400 dark:text-slate-500">No skills added yet.</p>}
              </div>
              <button onClick={() => setEditing(true)} className="mt-5 w-full btn-secondary text-sm py-2.5 flex items-center justify-center gap-2"><Plus className="w-4 h-4" /> Add skills</button>
            </motion.div>
          </section>

          <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card p-6">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="font-black text-slate-900 dark:text-white flex items-center gap-2">🏅 Badge collection</h2>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Sticker badges earned across your interviews.</p>
              </div>
              <span className="text-xs font-black text-slate-400 dark:text-slate-500">{badges.length} unique</span>
            </div>
            {badges.length ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6 pt-2">
                {badges.map((badge, index) => <StickerBadge key={`${badge.kind || badge.title}-${index}`} badge={badge} index={index} size={92} />)}
              </div>
            ) : (
              <div className="rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800 py-10 text-center">
                <span className="text-5xl">🏅</span>
                <p className="font-bold text-slate-700 dark:text-slate-200 mt-3">No badges yet</p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Score 80%+ or ace a category to unlock your first sticker.</p>
              </div>
            )}
          </motion.section>

          <section className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-black text-slate-900 dark:text-white flex items-center gap-2"><Calendar className="w-5 h-5 text-primary-500" /> Recent interviews</h2>
              <Link to="/history" className="text-xs font-bold text-primary-600 dark:text-primary-400 hover:underline">View all →</Link>
            </div>
            {recent.length ? (
              <div className="space-y-2">
                {recent.map(item => (
                  <Link key={item.id} to={`/results/${item.id}`} className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800 hover:border-primary-200 dark:hover:border-primary-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-all">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate">{item.stacks.join(' + ') || 'Interview'}</p>
                      <p className="text-xs text-slate-400 dark:text-slate-500">{formatDate(item.date)} · {item.questionCount} questions</p>
                    </div>
                    <span className={`text-sm font-black ${item.score >= 80 ? 'text-emerald-500' : item.score >= 60 ? 'text-amber-500' : 'text-red-500'}`}>{item.score}%</span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-8"><p className="text-sm text-slate-400 dark:text-slate-500">No interviews yet — your first result will appear here.</p></div>
            )}
          </section>

          <section className="card p-6 border-red-100 dark:border-red-900/30">
            <h2 className="font-black text-slate-900 dark:text-white flex items-center gap-2 mb-2"><ShieldCheck className="w-5 h-5 text-red-500" /> Account</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">You can delete your account and all interview data. This action is permanent.</p>
            <button onClick={handleDeleteAccount} disabled={busyDelete} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/40 font-bold text-sm hover:bg-red-100 dark:hover:bg-red-900/30 disabled:opacity-60">
              <Trash2 className="w-4 h-4" /> {busyDelete ? 'Deleting account…' : 'Delete account'}
            </button>
          </section>
        </div>
      )}

      <AnimatePresence>
        {editing && (
          <EditProfileModal
            user={profileUser}
            onClose={() => setEditing(false)}
            onSave={async (updates) => {
              await updateProfile(updates)
              await load()
              setEditing(false)
            }}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

function EditProfileModal({ user, onClose, onSave }) {
  const [name, setName] = useState(user?.name || '')
  const [avatar, setAvatar] = useState(user?.avatar || '🧑‍💻')
  const [avatarUrl, setAvatarUrl] = useState(typeof user?.avatar === 'string' && user.avatar.startsWith('http') ? user.avatar : '')
  const [skills, setSkills] = useState(user?.skills || [])
  const [newSkill, setNewSkill] = useState('')
  const [bio, setBio] = useState(user?.bio || '')
  const [education, setEducation] = useState(user?.education || '')
  const [experience, setExperience] = useState(user?.experience || '')
  const [targetRole, setTargetRole] = useState(user?.targetRole || '')
  const [github, setGithub] = useState(user?.links?.github || '')
  const [linkedin, setLinkedin] = useState(user?.links?.linkedin || '')
  const [portfolio, setPortfolio] = useState(user?.links?.portfolio || '')
  const [weeklyGoal, setWeeklyGoal] = useState(String(user?.weeklyGoal || 3))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const addSkill = () => {
    const value = newSkill.trim()
    if (!value || skills.includes(value)) { setNewSkill(''); return }
    setSkills(previous => [...previous, value].slice(0, 30))
    setNewSkill('')
  }

  const submit = async (event) => {
    event.preventDefault()
    if (!name.trim()) { setError('Please enter your name.'); return }
    const goal = Number(weeklyGoal)
    if (!Number.isInteger(goal) || goal < 1 || goal > 20) { setError('Weekly goal must be 1–20.'); return }
    setSaving(true)
    setError('')
    try {
      await onSave({
        name: name.trim(),
        avatar,
        skills,
        bio: bio.trim(),
        education: education.trim(),
        experience: experience.trim(),
        targetRole: targetRole.trim(),
        weeklyGoal: goal,
        links: { github: github.trim(), linkedin: linkedin.trim(), portfolio: portfolio.trim() },
      })
    } catch (saveError) {
      setError(messageFrom(saveError, 'Could not save your profile. Please try again.'))
      setSaving(false)
    }
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4" onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}>
      <motion.form onSubmit={submit} initial={{ opacity: 0, y: 20, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: 0.98 }} className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-2xl p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-black text-slate-900 dark:text-white">Edit profile</h2>
          <button type="button" onClick={onClose} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors" aria-label="Close"><X className="w-5 h-5 text-slate-400" /></button>
        </div>

        <label className="block text-xs font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2">Avatar</label>
        <div className="flex flex-wrap gap-2 mb-4">
          {AVATAR_CHOICES.map(choice => (
            <button key={choice} type="button" onClick={() => { setAvatar(choice); setAvatarUrl('') }} className={`w-11 h-11 rounded-2xl text-2xl flex items-center justify-center border-2 transition-all ${avatar === choice ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 scale-105' : 'border-slate-100 dark:border-slate-800 hover:border-primary-200 dark:hover:border-primary-800'}`}>
              {choice}
            </button>
          ))}
        </div>

        <label htmlFor="avatarUrl" className="block text-xs font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2">Or image URL</label>
        <input id="avatarUrl" value={avatarUrl} onChange={event => { setAvatarUrl(event.target.value); if (event.target.value.trim()) setAvatar(event.target.value.trim()) }} placeholder="https://…" className="input mb-4 text-sm" />

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="profileName" className="block text-xs font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2">Name</label>
            <input id="profileName" value={name} onChange={event => setName(event.target.value)} maxLength={80} className="input" />
          </div>
          <div>
            <label htmlFor="targetRole" className="block text-xs font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2">Target role</label>
            <input id="targetRole" value={targetRole} onChange={event => setTargetRole(event.target.value)} maxLength={120} placeholder="e.g. Frontend Developer" className="input" />
          </div>
        </div>

        <div className="mt-4">
          <label htmlFor="bio" className="block text-xs font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2">Bio</label>
          <textarea id="bio" value={bio} onChange={event => setBio(event.target.value)} maxLength={500} rows={3} placeholder="What are you learning and aiming for?" className="input resize-none" />
        </div>

        <div className="grid sm:grid-cols-2 gap-4 mt-4">
          <div>
            <label htmlFor="education" className="block text-xs font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2">Education</label>
            <input id="education" value={education} onChange={event => setEducation(event.target.value)} maxLength={200} placeholder="Degree, school" className="input" />
          </div>
          <div>
            <label htmlFor="experience" className="block text-xs font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2">Experience</label>
            <input id="experience" value={experience} onChange={event => setExperience(event.target.value)} maxLength={120} placeholder="e.g. 2 years / Fresher" className="input" />
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4 mt-4">
          <div>
            <label htmlFor="github" className="block text-xs font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2">GitHub URL</label>
            <input id="github" value={github} onChange={event => setGithub(event.target.value)} placeholder="https://github.com/..." className="input" />
          </div>
          <div>
            <label htmlFor="linkedin" className="block text-xs font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2">LinkedIn URL</label>
            <input id="linkedin" value={linkedin} onChange={event => setLinkedin(event.target.value)} placeholder="https://linkedin.com/in/..." className="input" />
          </div>
          <div>
            <label htmlFor="portfolio" className="block text-xs font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2">Portfolio URL</label>
            <input id="portfolio" value={portfolio} onChange={event => setPortfolio(event.target.value)} placeholder="https://..." className="input" />
          </div>
        </div>

        <div className="mt-4">
          <label htmlFor="weeklyGoal" className="block text-xs font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2">Weekly goal (tests/week)</label>
          <input id="weeklyGoal" type="number" min={1} max={20} value={weeklyGoal} onChange={event => setWeeklyGoal(event.target.value)} className="input max-w-[160px]" />
        </div>

        <div className="mt-5">
          <label className="block text-xs font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2">Skills</label>
          <div className="flex flex-wrap gap-2 mb-3">
            {skills.map(skill => (
              <span key={skill} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300 text-xs font-bold">
                {skill}
                <button type="button" onClick={() => setSkills(previous => previous.filter(item => item !== skill))} aria-label={`Remove ${skill}`}><X className="w-3.5 h-3.5" /></button>
              </span>
            ))}
            {!skills.length && <p className="text-xs text-slate-400 dark:text-slate-500">Add the technologies you want to be tested on.</p>}
          </div>
          <div className="flex gap-2">
            <input value={newSkill} onChange={event => setNewSkill(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); addSkill() } }} placeholder="e.g. React" className="input text-sm" />
            <button type="button" onClick={addSkill} className="btn-secondary px-4 py-2"><Plus className="w-4 h-4" /></button>
          </div>
        </div>

        {error && <p className="mt-4 text-sm font-semibold text-red-600 dark:text-red-400">{error}</p>}

        <div className="mt-6 flex flex-col sm:flex-row gap-3 sm:justify-end">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={saving} className="btn-primary inline-flex items-center justify-center gap-2 disabled:opacity-60">
            {saving ? 'Saving…' : <><Check className="w-4 h-4" /> Save changes</>}
          </button>
        </div>
      </motion.form>
    </motion.div>
  )
}
