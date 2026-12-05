import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import {
  AlertCircle, BadgeCheck, BarChart3, Calendar, Check, LogOut, Mail,
  Pencil, Plus, RefreshCw, Smartphone, Sparkles, Target, TrendingUp, Trophy, X,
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
  <motion.div
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    className="card p-5 relative overflow-hidden group"
  >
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

export default function Profile() {
  const { user, updateProfile, logout } = useAuth()
  const { theme } = useTheme()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(false)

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

  const chartData = useMemo(
    () => progress.map(point => ({
      label: `#${point.index}`,
      date: formatDate(point.date),
      score: point.score,
    })),
    [progress],
  )

  const handleLogout = async () => {
    await logout()
    window.location.assign('/')
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors">
      <AppHeader title="Profile" />

      {loading ? <Skeleton /> : error ? (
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
          {/* Hero */}
          <motion.section
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            className="card overflow-hidden border-transparent"
          >
            <div className="h-28 bg-gradient-to-r from-primary-600 via-indigo-600 to-violet-600 relative">
              <div className="absolute inset-0 opacity-25 bg-mesh-gradient" />
              <div className="absolute right-5 top-4 flex gap-2">
                <button onClick={() => setEditing(true)} className="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur text-white text-xs font-bold flex items-center gap-1.5 transition-colors">
                  <Pencil className="w-3.5 h-3.5" /> Edit profile
                </button>
              </div>
            </div>

            <div className="px-6 pb-6 -mt-12 relative">
              <div className="flex flex-col sm:flex-row sm:items-end gap-4">
                <Avatar avatar={profileUser?.avatar} name={profileUser?.name} size="xl" className="ring-4 ring-white dark:ring-slate-900 shadow-xl" />
                <div className="flex-1 min-w-0 sm:pb-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-2xl font-black text-slate-900 dark:text-white truncate">{profileUser?.name || 'Candidate'}</h1>
                    <BadgeCheck className="w-5 h-5 text-primary-500" />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    {profileUser?.email && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                        <Mail className="w-3.5 h-3.5" /> {profileUser.email}
                      </span>
                    )}
                    {profileUser?.mobile && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                        <Smartphone className="w-3.5 h-3.5" /> {profileUser.mobile}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      <Sparkles className="w-3.5 h-3.5" /> Member since {formatDate(profileUser?.createdAt)}
                    </span>
                  </div>
                </div>
                <div className="flex gap-2 sm:pb-1">
                  <Link to="/upload" className="btn-primary text-sm py-2.5 px-4">New interview</Link>
                  <button onClick={handleLogout} className="btn-secondary text-sm py-2.5 px-3 text-red-500 dark:text-red-400 border-red-100 dark:border-red-900/40 hover:border-red-300" aria-label="Log out">
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </motion.section>

          {/* Stats */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard icon={Target} label="Total tests" value={stats.totalTests} hint="Completed interviews" tone="bg-primary-300/40" />
            <StatCard icon={TrendingUp} label="Average score" value={`${stats.averageScore}%`} hint="Across all attempts" tone="bg-cyan-300/40" />
            <StatCard icon={Trophy} label="Best score" value={`${stats.bestScore}%`} hint="Personal record" tone="bg-amber-300/40" />
            <StatCard icon={BadgeCheck} label="Badges" value={stats.totalBadges} hint={`${badges.length} unique earned`} tone="bg-emerald-300/40" />
          </section>

          {/* Progress + skills */}
          <section className="grid lg:grid-cols-3 gap-6">
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card p-6 lg:col-span-2">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="font-black text-slate-900 dark:text-white flex items-center gap-2"><BarChart3 className="w-5 h-5 text-primary-500" /> Score progress</h2>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Your last {chartData.length || 0} evaluated interviews</p>
                </div>
                <span className="px-3 py-1.5 rounded-full bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400 text-xs font-black">
                  {stats.bestScore}% best
                </span>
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
                      <Tooltip
                        contentStyle={{
                          borderRadius: 14,
                          border: `1px solid ${theme === 'dark' ? '#334155' : '#e2e8f0'}`,
                          background: theme === 'dark' ? '#0f172a' : '#ffffff',
                          color: theme === 'dark' ? '#f1f5f9' : '#0f172a',
                          fontSize: 12,
                          fontWeight: 600,
                        }}
                        formatter={(value) => [`${value}%`, 'Score']}
                        labelFormatter={(_, payload) => payload?.[0]?.payload?.date || ''}
                      />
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
              <h2 className="font-black text-slate-900 dark:text-white flex items-center gap-2 mb-1"><Sparkles className="w-5 h-5 text-violet-500" /> Skills</h2>
              <p className="text-xs text-slate-400 dark:text-slate-500 mb-4">Used to personalise your interviews.</p>
              <div className="flex flex-wrap gap-2">
                {(profileUser?.skills || []).length ? (profileUser.skills).map(skill => (
                  <span key={skill} className="px-3 py-1.5 rounded-xl bg-primary-50 dark:bg-primary-900/20 border border-primary-100 dark:border-primary-900/50 text-primary-700 dark:text-primary-300 text-xs font-bold">
                    {skill}
                  </span>
                )) : (
                  <p className="text-sm text-slate-400 dark:text-slate-500">No skills added yet.</p>
                )}
              </div>
              <button onClick={() => setEditing(true)} className="mt-5 w-full btn-secondary text-sm py-2.5 flex items-center justify-center gap-2">
                <Plus className="w-4 h-4" /> Add skills
              </button>
            </motion.div>
          </section>

          {/* Badges */}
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
                {badges.map((badge, index) => (
                  <StickerBadge key={`${badge.kind || badge.title}-${index}`} badge={badge} index={index} size={92} />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800 py-10 text-center">
                <span className="text-5xl">🏅</span>
                <p className="font-bold text-slate-700 dark:text-slate-200 mt-3">No badges yet</p>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Score 80%+ or ace a category to unlock your first sticker.</p>
              </div>
            )}
          </motion.section>

          {/* Recent */}
          <section className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-black text-slate-900 dark:text-white flex items-center gap-2"><Calendar className="w-5 h-5 text-primary-500" /> Recent interviews</h2>
              <Link to="/history" className="text-xs font-bold text-primary-600 dark:text-primary-400 hover:underline">View all →</Link>
            </div>

            {recent.length ? (
              <div className="space-y-2">
                {recent.map(item => (
                  <Link
                    key={item.id}
                    to={`/results/${item.id}`}
                    className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800 hover:border-primary-200 dark:hover:border-primary-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-all"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate">{item.stacks.join(' + ') || 'Interview'}</p>
                      <p className="text-xs text-slate-400 dark:text-slate-500">{formatDate(item.date)} · {item.questionCount} questions</p>
                    </div>
                    <span className={`text-sm font-black ${item.score >= 80 ? 'text-emerald-500' : item.score >= 60 ? 'text-amber-500' : 'text-red-500'}`}>{item.score}%</span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-sm text-slate-400 dark:text-slate-500">No interviews yet — your first result will appear here.</p>
              </div>
            )}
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
  const [avatarUrl, setAvatarUrl] = useState(
    typeof user?.avatar === 'string' && user.avatar.startsWith('http') ? user.avatar : '',
  )
  const [skills, setSkills] = useState(user?.skills || [])
  const [newSkill, setNewSkill] = useState('')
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
    setSaving(true)
    setError('')
    try {
      await onSave({ name: name.trim(), avatar, skills })
    } catch (saveError) {
      setError(messageFrom(saveError, 'Could not save your profile. Please try again.'))
      setSaving(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4"
      onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}
    >
      <motion.form
        onSubmit={submit}
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: 0.98 }}
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-2xl p-6"
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-black text-slate-900 dark:text-white">Edit profile</h2>
          <button type="button" onClick={onClose} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors" aria-label="Close">
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        <label className="block text-xs font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2">Avatar</label>
        <div className="flex flex-wrap gap-2 mb-4">
          {AVATAR_CHOICES.map(choice => (
            <button
              key={choice}
              type="button"
              onClick={() => { setAvatar(choice); setAvatarUrl('') }}
              className={`w-11 h-11 rounded-2xl text-2xl flex items-center justify-center border-2 transition-all ${
                avatar === choice
                  ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 scale-105'
                  : 'border-slate-100 dark:border-slate-800 hover:border-primary-200 dark:hover:border-primary-800'
              }`}
            >
              {choice}
            </button>
          ))}
        </div>

        <label htmlFor="avatarUrl" className="block text-xs font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2">Or image URL</label>
        <input
          id="avatarUrl"
          value={avatarUrl}
          onChange={event => {
            setAvatarUrl(event.target.value)
            if (event.target.value.trim()) setAvatar(event.target.value.trim())
          }}
          placeholder="https://…"
          className="input mb-4 text-sm"
        />

        <label htmlFor="profileName" className="block text-xs font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2">Name</label>
        <input id="profileName" value={name} onChange={event => setName(event.target.value)} maxLength={80} className="input mb-4" />

        <label className="block text-xs font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2">Skills</label>
        <div className="flex flex-wrap gap-2 mb-3">
          {skills.map(skill => (
            <span key={skill} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300 text-xs font-bold">
              {skill}
              <button type="button" onClick={() => setSkills(previous => previous.filter(item => item !== skill))} aria-label={`Remove ${skill}`}>
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          ))}
          {!skills.length && <p className="text-xs text-slate-400 dark:text-slate-500">Add the technologies you want to be tested on.</p>}
        </div>
        <div className="flex gap-2 mb-5">
          <input
            value={newSkill}
            onChange={event => setNewSkill(event.target.value)}
            onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); addSkill() } }}
            placeholder="e.g. React"
            maxLength={40}
            className="input text-sm"
          />
          <button type="button" onClick={addSkill} className="btn-secondary px-4 flex items-center gap-1.5 text-sm"><Plus className="w-4 h-4" /> Add</button>
        </div>

        {error && <p className="text-xs font-semibold text-red-500 mb-3">{error}</p>}

        <div className="flex gap-3">
          <button type="submit" disabled={saving} className="btn-primary flex-1 py-3 flex items-center justify-center gap-2">
            <Check className="w-4 h-4" /> {saving ? 'Saving…' : 'Save changes'}
          </button>
          <button type="button" onClick={onClose} className="btn-secondary py-3">Cancel</button>
        </div>
      </motion.form>
    </motion.div>
  )
}
