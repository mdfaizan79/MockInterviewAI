import dotenv from 'dotenv'
import mongoose from 'mongoose'
import User from './models/User.js'
import TestSession from './models/TestSession.js'
import FollowUpInterview from './models/FollowUpInterview.js'
import PracticeMistake from './models/PracticeMistake.js'
import ProjectDeepDiveReport from './models/ProjectDeepDiveReport.js'
import ATSReport from './models/ATSReport.js'
import AiUsage from './models/AiUsage.js'
import { todayKolkata, addDaysToDateString } from './utils/kolkata.js'

dotenv.config()

const EMAIL = 'dashboard.qa.2026@example.com'
const TODAY = todayKolkata()
const daysAgo = (days, hour = 5) => {
  const date = new Date()
  date.setUTCDate(date.getUTCDate() - days)
  date.setUTCHours(hour, 10, 0, 0)
  return date
}

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI)
  const user = await User.findOne({ email: EMAIL })
  if (!user) throw new Error('QA user missing; complete the OTP login first.')

  user.name = 'Asha Rao'
  user.avatar = '🦊'
  user.targetRole = 'Frontend Engineer'
  user.weeklyGoal = 4
  user.experience = '3 years'
  user.education = 'B.Tech, Computer Science'
  user.bio = 'Frontend engineer who likes design systems and fast, accessible interfaces.'
  user.skills = ['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'Docker', 'Accessibility']
  user.savedResume = {
    fileName: 'asha-rao-frontend-2026.pdf',
    uploadedAt: daysAgo(12),
    name: 'Asha Rao',
    experience: '3 years',
    education: 'B.Tech, Computer Science',
    skills: ['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'Docker', 'Accessibility', 'Figma'],
    projects: 2,
    projectItems: [
      { name: 'Chat app', description: 'Realtime team chat with presence', tech: ['React', 'Socket.io', 'Redis'] },
      { name: 'Design system', description: 'Shared component library used by four teams', tech: ['React', 'TypeScript'] },
    ],
    companies: ['Northwind Labs'],
    summary: 'Frontend engineer focused on accessible products.',
    rawText: '',
  }
  await user.save()

  await Promise.all([
    TestSession.deleteMany({ user: user._id }),
    FollowUpInterview.deleteMany({ user: user._id }),
    PracticeMistake.deleteMany({ user: user._id }),
    ProjectDeepDiveReport.deleteMany({ user: user._id }),
    ATSReport.deleteMany({ user: user._id }),
  ])

  const scoreRows = [
    { days: 0, hour: 4, score: 92, stacks: ['React', 'TypeScript'], count: 12, cats: { React: [11, 12], TypeScript: [8, 10], PostgreSQL: [2, 4] } },
    { days: 1, hour: 6, score: 78, stacks: ['Node.js', 'PostgreSQL'], count: 10, cats: { 'Node.js': [8, 10], PostgreSQL: [6, 10], Docker: [3, 5] } },
    { days: 2, hour: 5, score: 65, stacks: ['React'], count: 10, cats: { React: [6, 10], TypeScript: [5, 8], Docker: [2, 6] } },
    { days: 4, hour: 7, score: 84, stacks: ['React', 'Node.js'], count: 15, cats: { React: [13, 15], 'Node.js': [9, 12], PostgreSQL: [5, 8] } },
    { days: 6, hour: 4, score: 73, stacks: ['PostgreSQL', 'Docker'], count: 10, cats: { PostgreSQL: [7, 10], Docker: [6, 10], 'Node.js': [4, 6] } },
    { days: 9, hour: 5, score: 88, stacks: ['React', 'TypeScript'], count: 10, cats: { React: [10, 10], TypeScript: [7, 8], Accessibility: [5, 6] } },
  ]

  const sessions = []
  for (const row of scoreRows) {
    const categories = Object.fromEntries(
      Object.entries(row.cats).map(([name, [correct, total]]) => [name, { correct, total }]),
    )
    const skillProofs = Object.entries(row.cats).slice(0, 3).map(([skill, [correct, total]]) => {
      const percentage = Math.round((correct / total) * 100)
      return {
        skill,
        label: percentage >= 75 ? 'Proven' : percentage >= 45 ? 'Shaky' : 'Not Shown',
        percentage,
        correct,
        total,
        answered: total,
        reason: 'Seeded QA data',
        tip: 'Revise the fundamentals and retry.',
        depthBreakdown: [],
      }
    })
    sessions.push(await TestSession.create({
      user: user._id,
      candidateName: user.name,
      selectedStacks: row.stacks,
      level: 'mid',
      questionCount: row.count,
      timeLimit: 900,
      status: 'evaluated',
      createdAt: daysAgo(row.days, row.hour),
      submittedAt: daysAgo(row.days, row.hour),
      evaluatedAt: daysAgo(row.days, row.hour),
      userAnswers: Array.from({ length: row.count }, (_, index) => ({
        questionId: index + 1,
        answer: 'A',
        timeTaken: 40,
        flagged: false,
      })),
      results: {
        totalScore: Math.round((row.score / 100) * row.count),
        maxScore: row.count,
        percentage: row.score,
        timeTaken: 600,
        categoryScores: categories,
        difficultyScores: { easy: { correct: 4, total: 5 }, medium: { correct: 3, total: 4 }, hard: { correct: 1, total: 2 } },
        typeScores: {},
        questionResults: [],
        skillProofs,
      },
      improvementPlan: 'Focus on Docker networking and PostgreSQL indexes.',
      badges: row.days === 0
        ? [{ id: 'speed-round', title: 'Fast Finisher', description: 'Completed a round ahead of time', kind: 'speed-round' }]
        : [],
    }))
  }

  const inProgress = await TestSession.create({
    user: user._id,
    candidateName: user.name,
    selectedStacks: ['React', 'TypeScript'],
    level: 'mid',
    questionCount: 10,
    timeLimit: 900,
    status: 'in_progress',
    createdAt: new Date(Date.now() - 5 * 60 * 1000),
    userAnswers: [
      { questionId: 1, answer: 'A', timeTaken: 40 },
      { questionId: 2, answer: 'C', timeTaken: 55 },
      { questionId: 3, answer: 'B', timeTaken: 61 },
    ],
    results: {},
  })

  await FollowUpInterview.create({
    user: user._id,
    technologies: ['JavaScript', 'React'],
    level: 'mid',
    mainQuestionCount: 5,
    status: 'completed',
    createdAt: daysAgo(3, 5),
    completedAt: daysAgo(3, 6),
    mainQuestions: [
      { id: 1, question: 'How does the event loop work?', tech: 'JavaScript' },
      { id: 2, question: 'Explain reconciliation.', tech: 'React' },
    ],
    turns: [
      { questionId: 1, kind: 'main', question: 'How does the event loop work?', answer: 'Macrotasks and microtasks…', mode: 'typed' },
      { questionId: 1, kind: 'followup', question: 'What about starvation?', answer: 'Microtasks can starve rendering…', mode: 'typed' },
      { questionId: 2, kind: 'main', question: 'Explain reconciliation.', answer: 'Diffing by key…', mode: 'typed' },
    ],
    report: { accuracy: 8, depth: 7, clarity: 8, overallFeedback: 'Strong reasoning.', perQuestion: [], topicsToStudy: ['Scheduling'] },
  })

  await FollowUpInterview.create({
    user: user._id,
    technologies: ['Behavioural'],
    level: 'mid',
    mainQuestionCount: 4,
    status: 'completed',
    createdAt: daysAgo(7, 5),
    completedAt: daysAgo(7, 6),
    mainQuestions: [{ id: 1, question: 'Tell me about a conflict.', tech: 'Behavioural' }],
    turns: [
      { questionId: 1, kind: 'main', question: 'Tell me about a conflict.', answer: 'I listened first…', mode: 'voice', durationSec: 82, wpm: 142, fillerCount: 2, fillerWords: [] },
    ],
    report: { accuracy: 7, depth: 6, clarity: 8, overallFeedback: 'Clear story.', perQuestion: [], topicsToStudy: ['STAR'] },
  })

  await FollowUpInterview.create({
    user: user._id,
    technologies: ['Behavioural'],
    level: 'mid',
    mainQuestionCount: 4,
    status: 'in_progress',
    createdAt: new Date(Date.now() - 12 * 60 * 1000),
    updatedAt: new Date(Date.now() - 4 * 60 * 1000),
    mainQuestions: [{ id: 1, question: 'Tell me about a hard bug.', tech: 'Behavioural' }],
    turns: [{ questionId: 1, kind: 'main', question: 'Tell me about a hard bug.', answer: 'It was a race condition…', mode: 'voice' }],
    current: { mainIndex: 0, followupCount: 1, pendingQuestionId: 1, pendingKind: 'followup', pendingQuestion: 'How did you isolate it?', done: false },
  })

  const practiceRows = [
    { dueDate: TODAY, status: 'active', tech: 'PostgreSQL', correctCount: 1, fingerprint: 'qa-1' },
    { dueDate: addDaysToDateString(TODAY, -2), status: 'active', tech: 'Docker', correctCount: 0, fingerprint: 'qa-2' },
    { dueDate: addDaysToDateString(TODAY, 2), status: 'active', tech: 'React', correctCount: 1, fingerprint: 'qa-3' },
    { dueDate: addDaysToDateString(TODAY, 4), status: 'active', tech: 'TypeScript', correctCount: 0, fingerprint: 'qa-4' },
    { dueDate: addDaysToDateString(TODAY, 6), status: 'learned', tech: 'React', correctCount: 3, refresherDone: false, fingerprint: 'qa-5' },
    { dueDate: addDaysToDateString(TODAY, 9), status: 'learned', tech: 'Node.js', correctCount: 3, refresherDone: true, fingerprint: 'qa-6' },
  ]
  for (const row of practiceRows) {
    await PracticeMistake.create({
      user: user._id,
      question: `QA practice question for ${row.tech}`,
      type: 'mcq',
      options: ['A', 'B', 'C', 'D'],
      correctAnswer: 'B',
      explanation: 'Seeded QA explanation.',
      wasWrong: true,
      lastReviewedAt: daysAgo(2, 3),
      ...row,
    })
  }

  await ProjectDeepDiveReport.create({
    user: user._id,
    createdAt: daysAgo(5, 5),
    project: { name: 'Design system', description: 'Shared component library', tech: ['React', 'TypeScript'] },
    report: {
      overallScore: 81,
      summary: 'Clear ownership and measurable impact.',
      areaReports: [],
      weakPoints: ['Scaling details'],
      improvements: ['Mention versioning strategy'],
    },
  })

  await ATSReport.create({
    user: user._id,
    fileName: 'asha-rao-frontend-2026.pdf',
    fileType: 'pdf',
    targetRole: 'Frontend Engineer',
    overallScore: 87,
    verdict: 'ATS Friendly',
    verdictNote: 'Parses cleanly.',
    lastCheckedAt: daysAgo(2, 4),
    createdAt: daysAgo(2, 4),
  })

  await AiUsage.findOneAndUpdate(
    { user: user._id, day: TODAY },
    { $set: { count: 7, limit: 30 } },
    { upsert: true, new: true },
  )

  console.log(JSON.stringify({
    user: String(user._id),
    sessions: sessions.length + 1,
    inProgress: String(inProgress._id),
    today: TODAY,
  }, null, 2))

  await mongoose.disconnect()
}

run().catch(async (error) => {
  console.error(error)
  await mongoose.disconnect().catch(() => {})
  process.exit(1)
})
