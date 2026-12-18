/**
 * Seeds deterministic QA fixtures for the responsive matrix:
 *  - a rich in-progress TestSession (test screen)
 *  - a rich evaluated TestSession with long answers/code (results screen)
 *  - a rich in-progress typed FollowUpInterview (chat screen)
 *  - a rich completed typed FollowUpInterview (report screen)
 *
 * Usage: node qa/responsive-2026-12-17/seed-matrix.mjs
 * Writes matrix-fixtures.json next to this script.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from '../../server/node_modules/dotenv/lib/main.js'
import mongoose from '../../server/node_modules/mongoose/index.js'
import User from '../../server/models/User.js'
import TestSession from '../../server/models/TestSession.js'
import FollowUpInterview from '../../server/models/FollowUpInterview.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const fixturePath = path.join(here, 'matrix-fixtures.json')
const dotenvPath = path.join(here, '../../server/.env')

dotenv.config({ path: dotenvPath })

const EMAIL = 'dashboard.qa.2026@example.com'
const LONG_WORD = 'architecture'
const LONG_ANSWER = Array.from({ length: 5000 }, (_, index) => `${LONG_WORD}${index % 97}`).join(' ')
const LONG_TOKEN = `token_${'abcdefghijklmnopqrstuvwxyz0123456789'.repeat(14)}`
const LONG_CODE = `const payload = ${JSON.stringify(LONG_TOKEN)}; // ${'x'.repeat(280)}`

const option = (letter, text) => `${letter}) ${text}`

const baseQuestion = (index, overrides = {}) => ({
  id: index,
  question: `Sample interview question ${index}: explain the main concept, a production trade-off, and one edge case.`,
  type: 'mcq',
  tech: 'React',
  difficulty: 'medium',
  options: [
    option('A', 'Use a derived value and memoize only the expensive child'),
    option('B', 'Recreate every value on each render and ignore referential stability'),
    option('C', 'Store derived state in a separate global store without selectors'),
    option('D', 'Suppress the dependency warning and ship it'),
  ],
  correctAnswer: 'A',
  explanation: 'Derived values should be computed during render; memoization is useful when referential stability or an expensive computation matters.',
  whyOthersWrong: {
    B: 'Unstable references cause unnecessary memo invalidation in consumers.',
    C: 'Duplicating derived state creates two sources of truth.',
    D: 'Suppressing the warning hides a real stale-closure risk.',
  },
  realWorldContext: 'Design-system tables often derive filtered rows and memoize cell renderers for large datasets.',
  topicsToStudy: ['Hooks', 'Memoization'],
  resources: ['React docs: You Might Not Need an Effect'],
  ...overrides,
})

const questions = [
  baseQuestion(1, {
    question: 'In React, what is the safest way to keep a derived list in sync without duplicating state?',
    tech: 'React',
    difficulty: 'easy',
    proofSkill: 'React',
    proofDepth: 2,
  }),
  baseQuestion(2, {
    question: 'True or false: calling setState during render of the same component is always unsafe in React.',
    type: 'true_false',
    tech: 'React',
    difficulty: 'medium',
    options: ['True', 'False'],
    correctAnswer: 'False',
    whyOthersWrong: null,
  }),
  baseQuestion(3, {
    question: 'Complete the statement: A ref updated during render without effects is useful for keeping the latest _____ available to callbacks.',
    type: 'fill_blank',
    tech: 'React',
    difficulty: 'easy',
    options: undefined,
    correctAnswer: 'value',
    whyOthersWrong: null,
  }),
  baseQuestion(4, {
    type: 'short_answer',
    tech: 'TypeScript',
    difficulty: 'hard',
    question:
      'Explain how you would design a typed, accessible combobox that supports async options, keyboard navigation, virtualized rows and server-side error recovery. Mention ARIA roles, focus management, race-condition handling, cache invalidation and how you would test it with assistive technology. ' +
      'Consider a very long question stem that needs to wrap cleanly across viewports without causing horizontal scrolling.',
    options: undefined,
    correctAnswer: 'Use role=combobox, aria-controls and aria-activedescendant; cancel stale requests with AbortController; keep focus on the input; announce loading and errors; test with VoiceOver/NVDA.',
    whyOthersWrong: null,
    proofSkill: 'TypeScript',
    proofDepth: 3,
  }),
  baseQuestion(5, {
    type: 'code_output',
    tech: 'TypeScript',
    difficulty: 'hard',
    question: `What does this TypeScript snippet print?\n\`\`\`ts\n${LONG_CODE}\nconsole.log(payload.length, payload.slice(0, 6))\n\`\`\`\nThe code block includes a deliberately long unbroken line that must scroll inside the block instead of widening the page.`,
    options: [
      option('A', `${LONG_TOKEN.length} token_`),
      option('B', 'undefined undefined'),
      option('C', `${LONG_TOKEN.length + 1} token_`),
      option('D', 'Compilation error'),
    ],
    correctAnswer: 'A',
    explanation:
      `The string has ${LONG_TOKEN.length} characters because it starts with token_ and repeats the alphabet block. slice(0, 6) returns token_.\n\n` +
      `Long code line for wrapping check: ${LONG_CODE}`,
    whyOthersWrong: {
      B: 'payload is a string, so length and slice exist.',
      C: 'String length counts every code unit exactly once.',
      D: 'The template literal is valid TypeScript.',
    },
    realWorldContext: 'Parsing large tokens or hashes in a code-review UI should never widen the surrounding layout.',
  }),
  baseQuestion(6, {
    question: 'Which option keeps a virtualized list accessible while scrolling quickly?',
    tech: 'React',
    difficulty: 'medium',
    options: [
      option('A', 'Remove semantics from every row'),
      option('B', 'Provide an accessible name, keep a logical tab order and announce the active row'),
      option('C', 'Use aria-hidden on the focused row'),
      option('D', 'Trap focus in a hidden offscreen node'),
    ],
    correctAnswer: 'B',
    explanation: 'Virtualized rows still need sensible semantics, focus management and announcements for assistive tech.',
    whyOthersWrong: { A: 'Rows need roles.', C: 'Hiding the focused row removes context.', D: 'Hidden focus traps create keyboard traps.' },
  }),
  baseQuestion(7, {
    question: 'In PostgreSQL, which index type best supports range queries over a timestamp column?',
    tech: 'PostgreSQL',
    difficulty: 'medium',
    options: [option('A', 'Hash'), option('B', 'B-tree'), option('C', 'BRIN only for small tables'), option('D', 'GIN')],
    correctAnswer: 'B',
    explanation: 'B-tree indexes keep ordered keys and support equality plus range predicates efficiently.',
    whyOthersWrong: { A: 'Hash indexes support equality only.', C: 'BRIN can help very large ordered tables but is not the general default.', D: 'GIN targets composite values such as arrays and documents.' },
  }),
  baseQuestion(8, {
    question: 'Why can a React context value with an inline object cause extra renders?',
    tech: 'React',
    difficulty: 'easy',
    proofSkill: 'React',
    proofDepth: 1,
  }),
  baseQuestion(9, {
    question: 'Which Docker layer caching hint is most reliable for Node.js images?',
    tech: 'Docker',
    difficulty: 'medium',
  }),
  baseQuestion(10, {
    question: 'What is a safe way to stream a large AI response to a mobile client?',
    tech: 'System Design',
    difficulty: 'hard',
    options: [
      option('A', 'Buffer the whole response in memory first'),
      option('B', 'Stream chunks with backpressure and abort on disconnect'),
      option('C', 'Disable timeouts'),
      option('D', 'Send one giant JSON payload'),
    ],
    correctAnswer: 'B',
    explanation: 'Streaming with backpressure keeps memory bounded and lets cancellation free upstream resources.',
    whyOthersWrong: { A: 'Buffering grows memory unpredictably.', C: 'Missing timeouts leak hung requests.', D: 'A single payload delays first token and hurts weak devices.' },
  }),
]

const questionResults = [
  { questionId: 1, correct: true, partialScore: 1 },
  {
    questionId: 2,
    correct: false,
    partialScore: 0.35,
    aiEvaluation: {
      specificFeedback: 'You named referential stability but did not explain the stale closure failure mode clearly enough.',
      whatWasRight: ['Mentioned memoization dependencies', 'Noted that inline objects re-render consumers'],
      whatWasMissing: ['A concrete stale-closure example', 'The effect cleanup interaction'],
      idealAnswer:
        'Explain that setState during render of the same component is allowed as a render-phase update when guarded by a condition; it is not always unsafe, but it must be predictable and cannot update other components during render.',
    },
  },
  {
    questionId: 3,
    correct: false,
    partialScore: 0.5,
    aiEvaluation: {
      specificFeedback: 'Your explanation of focus containment is solid; async error recovery is missing a retry boundary.',
      whatWasRight: ['Kept focus in the input', 'Used aria-activedescendant correctly'],
      whatWasMissing: ['AbortController for stale requests', 'aria-live announcement for errors'],
      idealAnswer:
        'Use a combobox pattern with listbox options, keep DOM focus on the input, manage aria-activedescendant, cancel stale requests with AbortController, debounce input and announce loading/error via a polite live region.',
    },
  },
  { questionId: 4, correct: true, partialScore: 1 },
  { questionId: 5, correct: true, partialScore: 1 },
  {
    questionId: 6,
    correct: false,
    partialScore: 0.25,
    aiEvaluation: {
      specificFeedback: 'The answer listed tools without tying them to a debugging sequence.',
      whatWasRight: ['Mentioned container logs'],
      whatWasMissing: ['Reproduce locally', 'Compare image layers and check resource limits'],
      idealAnswer:
        'Reproduce with the same image digest, inspect docker logs and exit codes, compare environment variables, check layer cache and resource limits, then add a health check and structured logs.',
    },
  },
]

const skillProofs = [
  {
    skill: 'React',
    label: 'Proven',
    percentage: 92,
    correct: 3,
    total: 4,
    answered: 4,
    reason: 'Answered 3/4 React questions correctly and cleared the deepest one.',
    tip: 'Keep practising render-phase updates and effect dependencies.',
    depthBreakdown: [
      { depth: 1, correct: 1, total: 1 },
      { depth: 2, correct: 1, total: 1 },
      { depth: 3, correct: 1, total: 2 },
    ],
  },
  {
    skill: 'TypeScript',
    label: 'Shaky',
    percentage: 60,
    correct: 3,
    total: 5,
    answered: 5,
    reason: 'Showed working knowledge of TypeScript types, but the deeper async UI scenario exposed gaps.',
    tip: 'Review discriminated unions and request cancellation patterns.',
    depthBreakdown: [
      { depth: 1, correct: 1, total: 1 },
      { depth: 2, correct: 1, total: 2 },
      { depth: 3, correct: 1, total: 2 },
    ],
  },
  {
    skill: 'Docker',
    label: 'Not Shown',
    percentage: 25,
    correct: 1,
    total: 4,
    answered: 4,
    reason: 'Only surfaced basics; no production debugging depth was demonstrated.',
    tip: 'Rehearse layer caching, container logs and health checks.',
    depthBreakdown: [{ depth: 1, correct: 1, total: 2 }, { depth: 2, correct: 0, total: 2 }],
  },
]

const improvementPlan = `# Your improvement roadmap

## Focus areas
- **Strengthen async UI state**: practise cancellation, optimistic updates and live-region announcements.
- **Rehearse Docker debugging**: describe a repeatable log → layers → resources sequence.

## Practice tasks
- [ ] Rebuild one combobox from scratch with keyboard support and tests.
- [ ] Explain PostgreSQL B-tree indexes out loud in 90 seconds.
- [ ] Debug one failing container using only logs and inspect output.
- [ ] Re-answer the missed questions from this round.

## Next round
Schedule a short ${'focused'.repeat(1)} round with React, TypeScript and PostgreSQL.`

const inProgressTest = {
  questions,
  userAnswers: [
    { questionId: 1, answer: 'A', timeTaken: 32, flagged: false },
    { questionId: 2, answer: 'True', timeTaken: 44, flagged: true },
  ],
}

const evaluatedTest = {
  questions,
  userAnswers: [
    { questionId: 1, answer: 'A', timeTaken: 35, flagged: false },
    { questionId: 2, answer: LONG_ANSWER, timeTaken: 205, flagged: true },
    { questionId: 3, answer: `Focus stays on the input. ${LONG_CODE}`, timeTaken: 118, flagged: false },
    { questionId: 4, answer: 'False', timeTaken: 22, flagged: true },
    { questionId: 5, answer: 'value', timeTaken: 41, flagged: false },
    { questionId: 6, answer: 'Check the logs and restart the container.'.repeat(12), timeTaken: 66, flagged: false },
  ],
  results: {
    totalScore: 4,
    maxScore: 6,
    percentage: 67,
    timeTaken: 612,
    categoryScores: {
      React: { correct: 3, total: 4, pct: 75 },
      TypeScript: { correct: 2, total: 3, pct: 67 },
      'PostgreSQL & Query Tuning': { correct: 1, total: 2, pct: 50 },
      Docker: { correct: 0, total: 1, pct: 0 },
    },
    difficultyScores: {
      easy: { correct: 2, total: 2, pct: 100 },
      medium: { correct: 2, total: 3, pct: 67 },
      hard: { correct: 0, total: 1, pct: 0 },
    },
    typeScores: {
      mcq: { correct: 1, total: 1, pct: 100 },
      true_false: { correct: 1, total: 1, pct: 100 },
      fill_blank: { correct: 1, total: 1, pct: 100 },
      short_answer: { correct: 1, total: 2, pct: 50 },
      code_output: { correct: 0, total: 1, pct: 0 },
    },
    questionResults,
    skillProofs,
  },
  improvementPlan,
  badges: [
    { id: 'speed-round', title: 'Fast Finisher', description: 'Completed a round ahead of time', kind: 'speed-round' },
    { id: 'category-expert', title: 'React Expert', description: 'Scored 100% on React questions', kind: 'category-expert' },
  ],
}

const mainQuestions = [
  { id: 1, question: 'How does the JavaScript event loop schedule microtasks vs macrotasks?', tech: 'JavaScript' },
  { id: 2, question: 'How would you design a resilient React data-fetching layer?', tech: 'React' },
  { id: 3, question: 'Walk through caching and invalidation for a read-heavy API.', tech: 'System Design' },
  { id: 4, question: 'How do you debug a memory leak in a long-lived browser app?', tech: 'JavaScript' },
  { id: 5, question: 'What trade-offs matter when streaming AI responses to mobile clients?', tech: 'System Design' },
]

const followUpTurns = [
  {
    questionId: 1,
    kind: 'main',
    question: mainQuestions[0].question,
    answer:
      'Microtasks run after the current task and drain completely before rendering; macrotasks wait for the next turn. ' +
      `A long token example: ${LONG_TOKEN}`,
    mode: 'typed',
  },
  {
    questionId: 1,
    kind: 'followup',
    question: 'What happens if a recursive microtask never yields?',
    answer: 'It starves rendering and timers because the microtask queue must drain before the browser can paint.',
    mode: 'typed',
  },
  {
    questionId: 2,
    kind: 'main',
    question: mainQuestions[1].question,
    answer:
      'I would wrap fetch in a typed client with cancellation, retries with jitter, normalized errors and per-key cache invalidation.\n\n' +
      `\`\`\`ts\n${LONG_CODE}\n\`\`\`\n` +
      'The code block contains a deliberately long unbroken line to verify both the chat transcript and composer keep the page width stable.',
    mode: 'typed',
  },
  {
    questionId: 3,
    kind: 'main',
    question: mainQuestions[2].question,
    answer:
      'Use request coalescing for hot keys, short TTLs for volatile reads, stale-while-revalidate for dashboards and explicit invalidation after writes. ' +
      'For very long unstructured answers, wrap safely without hiding content. '.repeat(8),
    mode: 'typed',
  },
]

const followUpCurrent = {
  mainIndex: 3,
  followupCount: 0,
  pendingQuestionId: 4,
  pendingKind: 'main',
  pendingQuestion:
    'Describe how you would isolate a memory leak that only appears after several hours in a long-lived single-page application, including the tools you would use and the signals you would compare. ' +
    'Include a very long question stem so the chat bubble wraps cleanly on small screens.',
  done: false,
}

const richFollowUpReport = {
  accuracy: 8,
  depth: 7,
  clarity: 9,
  overallFeedback:
    'Strong structured answers with clear trade-offs.\n\n' +
    'Tighten your explanation of cache invalidation and include one measured production example. ' +
    `Long code line to wrap: ${LONG_CODE}`,
  perQuestion: [
    {
      questionId: 1,
      question: mainQuestions[0].question,
      score: { accuracy: 9, depth: 8, clarity: 9 },
      feedback: 'Clear ordering of microtasks and macrotasks with a useful starvation example.',
      betterAnswer:
        'A strong answer describes the call stack, task queue and microtask queue, notes that microtasks drain after each task and before paint, and gives a concrete starvation or scheduling example.',
    },
    {
      questionId: 2,
      question: mainQuestions[1].question,
      score: { accuracy: 7, depth: 7, clarity: 8 },
      feedback: 'Good structure; add cancellation and typed error boundaries.',
      betterAnswer:
        `Use a typed request function with AbortController, retry with jitter and typed error unions.\n${LONG_CODE}`,
    },
    {
      questionId: 3,
      question: mainQuestions[2].question,
      score: { accuracy: 7, depth: 6, clarity: 8 },
      feedback: 'Mentioned invalidation but not stampede protection.',
      betterAnswer:
        'Combine request coalescing, TTLs, stale-while-revalidate and explicit invalidation on writes; protect hot keys with single-flight requests.',
    },
  ],
  topicsToStudy: ['Event loop starvation', 'Request cancelation', 'Cache stampede', 'React error boundaries', 'Streaming backpressure'],
}

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI)
  const user = await User.findOne({ email: EMAIL })
  if (!user) throw new Error(`QA user ${EMAIL} is missing; run the dashboard seed first.`)

  // Remove previously-created fixtures if this script is re-run.
  if (fs.existsSync(fixturePath)) {
    try {
      const previous = JSON.parse(fs.readFileSync(fixturePath, 'utf8'))
      const oldIds = [previous.testSessionId, previous.resultsSessionId].filter(id => mongoose.isValidObjectId(id))
      const oldFollowUpIds = [previous.chatSessionId, previous.followUpReportId].filter(id => mongoose.isValidObjectId(id))
      if (oldIds.length) await TestSession.deleteMany({ _id: { $in: oldIds } })
      if (oldFollowUpIds.length) await FollowUpInterview.deleteMany({ _id: { $in: oldFollowUpIds } })
    } catch { /* ignore corrupt fixture file */ }
  }

  const now = new Date()
  const testSession = await TestSession.create({
    user: user._id,
    candidateName: user.name,
    selectedStacks: ['React', 'TypeScript', 'PostgreSQL', 'Docker'],
    proofSkills: ['React', 'TypeScript'],
    level: 'mid',
    tone: 'technical',
    questionCount: questions.length,
    // 24h so multi-hour QA matrix runs never hit auto-submit on the shared fixture.
    timeLimit: 86400,
    questionTypes: ['mcq', 'true_false', 'fill_blank', 'short_answer', 'code_output'],
    questions,
    userAnswers: inProgressTest.userAnswers,
    status: 'in_progress',
    createdAt: now,
  })

  const resultsSession = await TestSession.create({
    user: user._id,
    candidateName: `${user.name} (Responsive long-content fixture)`,
    candidateExp: '3 years',
    selectedStacks: ['React', 'TypeScript', 'PostgreSQL & Query Tuning', 'Docker'],
    proofSkills: ['React', 'TypeScript', 'Docker'],
    level: 'mid',
    tone: 'technical',
    questionCount: questions.length,
    timeLimit: 900,
    questionTypes: ['mcq', 'true_false', 'fill_blank', 'short_answer', 'code_output'],
    questions,
    userAnswers: evaluatedTest.userAnswers,
    results: evaluatedTest.results,
    improvementPlan: evaluatedTest.improvementPlan,
    badges: evaluatedTest.badges,
    status: 'evaluated',
    createdAt: new Date(now.getTime() - 25 * 60 * 1000),
    submittedAt: new Date(now.getTime() - 12 * 60 * 1000),
    evaluatedAt: new Date(now.getTime() - 11 * 60 * 1000),
  })

  const chatSession = await FollowUpInterview.create({
    user: user._id,
    technologies: ['JavaScript', 'React', 'System Design'],
    level: 'mid',
    mainQuestionCount: mainQuestions.length,
    status: 'in_progress',
    mainQuestions,
    turns: followUpTurns,
    current: followUpCurrent,
  })

  const followUpReport = await FollowUpInterview.create({
    user: user._id,
    technologies: ['JavaScript', 'React', 'System Design'],
    level: 'mid',
    mainQuestionCount: mainQuestions.length,
    status: 'completed',
    mainQuestions,
    turns: followUpTurns.slice(0, 3),
    report: richFollowUpReport,
    completedAt: new Date(now.getTime() - 2 * 60 * 60 * 1000),
  })

  const fixtures = {
    seededAt: new Date().toISOString(),
    userId: String(user._id),
    testSessionId: String(testSession._id),
    resultsSessionId: String(resultsSession._id),
    chatSessionId: String(chatSession._id),
    followUpReportId: String(followUpReport._id),
    longAnswerWords: 5000,
    longTokenLength: LONG_TOKEN.length,
  }
  fs.writeFileSync(fixturePath, JSON.stringify(fixtures, null, 2))
  console.log(JSON.stringify(fixtures, null, 2))
  await mongoose.disconnect()
}

run().catch(async (error) => {
  console.error(error)
  await mongoose.disconnect().catch(() => {})
  process.exit(1)
})
