import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildActiveItems,
  buildCta,
  buildDashboard,
  buildHeatmap,
  buildRecommendations,
  computeIstStreak,
  computeWeeklyGoal,
  DASHBOARD_CACHE_TTL_MS,
  getCachedDashboard,
  invalidateDashboardCache,
  levelFromXp,
  ownerQuery,
  setCachedDashboard,
  xpForSession,
} from '../controllers/dashboardController.js'

const USER = {
  _id: 'user-a',
  name: 'Asha Rao',
  avatar: '🧑‍💻',
  weeklyGoal: 5,
  targetRole: 'Frontend Engineer',
  createdAt: '2026-01-04T00:00:00.000Z',
  savedResume: {
    fileName: 'asha.pdf',
    uploadedAt: '2026-12-01T00:00:00.000Z',
    skills: ['React', 'SQL', 'Node.js'],
    projects: 2,
    projectItems: [{ name: 'Chat app' }],
  },
}

const NOW = new Date('2026-12-16T06:00:00.000Z').getTime()
const TODAY = '2026-12-16'

const session = (overrides = {}) => ({
  _id: 's1',
  user: 'user-a',
  selectedStacks: ['React'],
  questionCount: 10,
  timeLimit: 900,
  status: 'evaluated',
  createdAt: '2026-12-10T05:00:00.000Z',
  evaluatedAt: '2026-12-10T05:10:00.000Z',
  userAnswers: [{ questionId: 1 }, { questionId: 2 }],
  badges: [],
  results: {
    percentage: 90,
    categoryScores: {
      React: { correct: 9, total: 10 },
      SQL: { correct: 2, total: 5 },
    },
    skillProofs: [
      { skill: 'React', label: 'Proven', percentage: 90 },
      { skill: 'SQL', label: 'Shaky', percentage: 40 },
    ],
  },
  ...overrides,
})

const followUp = (overrides = {}) => ({
  _id: 'f1',
  user: 'user-a',
  technologies: ['JavaScript'],
  mainQuestionCount: 5,
  status: 'completed',
  turns: [
    { kind: 'main', mode: 'typed' },
    { kind: 'followup', mode: 'typed' },
    { kind: 'main', mode: 'typed' },
  ],
  report: { accuracy: 8, depth: 6, clarity: 7 },
  createdAt: '2026-12-12T05:00:00.000Z',
  completedAt: '2026-12-12T05:30:00.000Z',
  ...overrides,
})

const practice = (overrides = {}) => ({
  _id: 'p1',
  user: 'user-a',
  status: 'active',
  dueDate: TODAY,
  refresherDone: false,
  correctCount: 0,
  ...overrides,
})

const fixedDataset = () => ({
  user: USER,
  sessions: [
    session({
      _id: 's2',
      status: 'in_progress',
      createdAt: '2026-12-15T05:00:00.000Z',
      evaluatedAt: null,
      submittedAt: null,
      userAnswers: [{ questionId: 1 }, { questionId: 2 }],
      questionCount: 6,
      results: undefined,
    }),
    session({
      _id: 's3',
      status: 'evaluated',
      createdAt: '2026-12-14T05:00:00.000Z',
      evaluatedAt: '2026-12-14T05:10:00.000Z',
      userAnswers: [{ questionId: 1 }, { questionId: 2 }, { questionId: 3 }, { questionId: 4 }],
      questionCount: 5,
      results: {
        percentage: 60,
        categoryScores: {
          React: { correct: 6, total: 10 },
          SQL: { correct: 0, total: 2 },
        },
        skillProofs: [
          { skill: 'React', label: 'Proven', percentage: 70 },
          { skill: 'SQL', label: 'Shaky', percentage: 30 },
          { skill: 'Docker', label: 'Not Shown', percentage: 0 },
        ],
      },
    }),
    session(),
  ],
  followUps: [followUp()],
  practice: [
    practice({ _id: 'p1', status: 'active', dueDate: TODAY, correctCount: 3 }),
    practice({ _id: 'p2', status: 'active', dueDate: '2026-12-14', correctCount: 0 }),
    practice({ _id: 'p3', status: 'active', dueDate: '2026-12-20', correctCount: 0 }),
    practice({ _id: 'p4', status: 'learned', dueDate: '2026-12-23', refresherDone: false, correctCount: 2 }),
  ],
  deepDives: [],
  atsReports: [],
  aiUsage: { count: 7, limit: 30 },
  today: TODAY,
  now: NOW,
})

test('ownerQuery scopes every dashboard query to the authenticated user', () => {
  assert.deepEqual(ownerQuery('user-a'), { user: 'user-a' })
  assert.notDeepEqual(ownerQuery('user-a'), ownerQuery('user-b'))
  assert.throws(() => ownerQuery(), (error) => {
    assert.equal(error.status, 401)
    return true
  })
})

test('aggregate stats, practice, proof and feature scores are correct', () => {
  const data = buildDashboard(fixedDataset())

  assert.equal(data.user.id, 'user-a')
  assert.equal(data.user.firstName, 'Asha')
  assert.equal(data.stats.totalInterviews, 3)
  assert.equal(data.stats.averageScore, 73)
  assert.equal(data.stats.bestScore, 90)
  assert.equal(data.stats.questionsPracticed, 2 + 4 + 2 + 3 + 5)
  assert.equal(data.stats.skillsProven, 1)

  assert.deepEqual(data.practice, { dueToday: 1, overdue: 1, upcoming: 2, learned: 1, total: 4 })
  assert.equal(data.proof.proven, 1)
  assert.equal(data.proof.shaky, 1)
  assert.equal(data.proof.notShown, 1)
  assert.equal(data.proof.weakSkills[0].skill, 'SQL')

  assert.equal(data.featureStats['technical-test'].attempts, 2)
  assert.equal(data.featureStats['technical-test'].lastScore, 60)
  assert.equal(data.featureStats['ai-followup'].attempts, 1)
  assert.equal(data.featureStats['ai-followup'].lastScore, 70)
  assert.equal(data.featureStats['practice-mistakes'].lastScore, 25)

  assert.equal(data.user.weeklyGoal.completed, 2)
  assert.equal(data.user.weeklyGoal.goal, 5)
  assert.equal(data.user.weeklyGoal.percent, 40)
  assert.equal(data.aiUsage.used, 7)
  assert.equal(data.aiUsage.limit, 30)
  assert.equal(data.aiUsage.remaining, 23)
  assert.ok(data.aiUsage.resetsAt.startsWith('2026-12-17T00:00:00+05:30'))
})

test('IST streak treats 23:59 and 00:01 as different days', () => {
  const before = '2026-12-15T18:29:00.000Z' // 2026-12-15 23:59 IST
  const after = '2026-12-15T18:31:00.000Z' // 2026-12-16 00:01 IST

  const streak = computeIstStreak([before, after], '2026-12-16')
  assert.equal(streak.current, 2)
  assert.equal(streak.longest, 2)
  assert.equal(streak.activeToday, true)

  const older = computeIstStreak([before], '2026-12-16')
  assert.equal(older.current, 1, 'yesterday still keeps the streak alive')

  const stale = computeIstStreak([before], '2026-12-18')
  assert.equal(stale.current, 0, 'a gap of more than one day breaks the streak')

  const heatmap = buildHeatmap([before, after], { today: '2026-12-16', weeks: 2 })
  const counts = Object.fromEntries(heatmap.map(day => [day.date, day.count]))
  assert.equal(counts['2026-12-15'], 1)
  assert.equal(counts['2026-12-16'], 1)
  assert.equal(heatmap.length, 14)
})

test('weekly goal counts only the current IST Monday-to-today window', () => {
  const dates = [
    '2026-12-14T10:00:00.000Z', // Monday -> counts
    '2026-12-15T18:31:00.000Z', // Tuesday 00:01 IST -> counts
    '2026-12-13T10:00:00.000Z', // Sunday before -> ignored
  ]
  const week = computeWeeklyGoal(dates, 4, '2026-12-16')
  assert.equal(week.completed, 2)
  assert.equal(week.goal, 4)
  assert.equal(week.percent, 50)
  assert.equal(week.startsOn, '2026-12-14')
})

test('a failed section returns null and flags the error while the rest renders', () => {
  const data = buildDashboard({ ...fixedDataset(), failedSections: ['practice', 'techStrength'] })
  assert.equal(data.practice, null)
  assert.equal(data.techStrength, null)
  assert.equal(data.stats.totalInterviews, 3)
  assert.equal(data.resume.exists, true)
  assert.deepEqual(data.meta.errors.map(error => error.section).sort(), ['practice', 'techStrength'])
})

test('the dashboard cache expires and can be invalidated per user', async () => {
  const now = Date.now()
  await setCachedDashboard('user-a', { value: 1 }, DASHBOARD_CACHE_TTL_MS)
  assert.deepEqual(await getCachedDashboard('user-a', now), { value: 1 })
  assert.equal(await getCachedDashboard('user-b', now), null)
  assert.equal(await getCachedDashboard('user-a', now + DASHBOARD_CACHE_TTL_MS + 1), null)

  await setCachedDashboard('user-a', { value: 2 })
  await invalidateDashboardCache('user-a')
  assert.equal(await getCachedDashboard('user-a'), null)
})

test('smart CTA priority is active interview, then due reviews, then resume, then recommendation', () => {
  const active = [{ subtitle: 'Technical Test', resumeUrl: '/test/s2', featureId: 'technical-test' }]
  const due = { dueToday: 2, overdue: 1 }
  const noResume = { exists: false }
  const resume = { exists: true }
  const recommendations = [{ featureId: 'technical-test', title: 'Retest SQL', prefill: { tech: 'SQL' } }]

  assert.equal(buildCta({ activeItems: active, practice: due, resume: noResume, recommendations }).kind, 'resume')
  assert.equal(buildCta({ activeItems: [], practice: due, resume: noResume, recommendations }).kind, 'practice')
  assert.equal(buildCta({ activeItems: [], practice: { dueToday: 0, overdue: 0 }, resume: noResume, recommendations }).kind, 'upload')
  const recommended = buildCta({ activeItems: [], practice: { dueToday: 0, overdue: 0 }, resume, recommendations })
  assert.equal(recommended.kind, 'recommended')
  assert.equal(recommended.label, 'Retest SQL')
})

test('recommendations prefer a weak skill, then due reviews, then an untried feature', () => {
  const recommendations = buildRecommendations({
    featureStats: { 'project-deepdive': { attempts: 0 }, 'hr-round': { attempts: 0 } },
    practice: { dueToday: 3, overdue: 0 },
    resume: { exists: true },
    techStrength: [
      { subject: 'React', score: 88 },
      { subject: 'SQL', score: 42 },
    ],
    lastActivityAt: '2026-12-15T05:00:00.000Z',
    now: NOW,
  })
  assert.equal(recommendations.length, 3)
  assert.equal(recommendations[0].featureId, 'technical-test')
  assert.match(recommendations[0].reason, /SQL.*42%/)
  assert.deepEqual(recommendations[0].prefill, { tech: 'SQL' })
  assert.equal(recommendations[1].featureId, 'practice-mistakes')
  assert.equal(recommendations[2].featureId, 'project-deepdive')
})

test('active items expose progress, resume URL and remaining server time', () => {
  const items = buildActiveItems({
    sessions: [session({
      _id: 's2',
      status: 'in_progress',
      createdAt: new Date(NOW - 300_000).toISOString(),
      questionCount: 6,
      timeLimit: 900,
      userAnswers: [{ questionId: 1 }, { questionId: 2 }, { questionId: 3 }],
    })],
    followUps: [followUp({
      _id: 'f2',
      status: 'in_progress',
      mainQuestionCount: 5,
      turns: [{ kind: 'main', mode: 'voice' }],
      report: {},
    })],
    now: NOW,
  })
  assert.equal(items.length, 2)
  const testItem = items.find(item => item.kind === 'test')
  assert.equal(testItem.progressLabel, '3 of 6 answered')
  assert.equal(testItem.percent, 50)
  assert.equal(testItem.remainingSeconds, 600)
  assert.equal(testItem.resumeUrl, '/test/s2')

  const followItem = items.find(item => item.kind === 'followup')
  assert.equal(followItem.featureId, 'voice-interview')
  assert.equal(followItem.progressLabel, 'Question 2 of 5')
  assert.equal(followItem.resumeUrl, '/voice-interview/f2')
})

test('XP and level are derived from real sessions', () => {
  const xp = xpForSession(session())
  assert.equal(xp, 25 + 10 * 4 + 9 * 6)
  const level = levelFromXp(xp)
  assert.equal(level.level, 1)
  assert.equal(level.title, 'Explorer')
  assert.equal(level.xpToNext, 150 - xp)
  assert.equal(levelFromXp(0).level, 1)
  assert.equal(levelFromXp(287).level, 2)
})

test('the payload never contains correct answers or hidden tests', () => {
  const data = buildDashboard({
    ...fixedDataset(),
    sessions: [session({
      questions: [{ id: 1, correctAnswer: 'B', hiddenTests: ['assert(false)'] }],
      results: { ...session().results, questionResults: [{ questionId: 1, correct: true }] },
    })],
  })
  const serialized = JSON.stringify(data)
  assert.doesNotMatch(serialized, /correctAnswer/i)
  assert.doesNotMatch(serialized, /hiddenTests/i)
})
