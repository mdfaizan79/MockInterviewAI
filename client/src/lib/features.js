import {
  Brain, Briefcase, Code2, Compass, FileText, FolderGit2, Handshake, History,
  Home, LayoutDashboard, MessageSquareMore, Mic, ShieldCheck, Sparkles, User,
} from 'lucide-react'

/**
 * The single source of truth for every feature in the product.
 *
 * The desktop mega-menu, mobile bottom sheet, dashboard hub, command palette
 * and recommendation engine all read from this array. Adding a feature later
 * is a one-line change here.
 *
 * status: 'ready' | 'new' | 'beta' | 'coming-soon'
 * category: 'technical' | 'behavioral' | 'coding' | 'practice'
 * inHub: false keeps utility pages out of the 8-card "Choose your interview"
 * grid while still making them available through the Practice menu.
 */
export const FEATURES = [
  {
    id: 'technical-test',
    name: 'Technical Test',
    icon: FileText,
    color: 'violet',
    route: '/upload',
    category: 'technical',
    status: 'new',
    badge: 'New',
    menus: ['interviews'],
    inHub: true,
    description: 'A resume-based test with MCQ, true/false, fill-in, short answer and code-output questions.',
    bestFor: 'A realistic screening round built from your own CV.',
    duration: '15–25 min',
    aiCost: 8,
    steps: [
      'Upload or reuse your saved resume.',
      'Pick the stacks, level and question mix.',
      'Answer timed or untimed questions.',
      'Review scores, skill proofs and a study plan.',
    ],
    reportIncludes: ['Score by skill and difficulty', 'Resume Proof Score', 'Explanations and study links'],
    tips: ['Use a text-based PDF or DOCX.', 'Start with 10 questions for a quick baseline.'],
    prefill: { level: 'junior', questionCount: 10 },
  },
  {
    id: 'practice-mistakes',
    name: 'Practice My Mistakes',
    icon: Brain,
    color: 'lime',
    route: '/practice',
    category: 'practice',
    status: 'ready',
    badge: null,
    menus: ['interviews', 'practice'],
    inHub: true,
    description: 'Wrong, unanswered and flagged questions return on a 1, 3 and 7 day schedule.',
    bestFor: 'Turning repeated mistakes into remembered answers.',
    duration: '5–10 min',
    aiCost: 2,
    steps: [
      'Finish an interview so mistakes are collected.',
      'Open the due queue for today.',
      'Answer again and read the explanation.',
      'Come back as the 1/3/7 day schedule advances.',
    ],
    reportIncludes: ['Due-today queue', 'Learned count', 'Progress history'],
    tips: ['Clear due reviews before starting a new test.', 'Review weak technologies first.'],
    prefill: {},
  },
  {
    id: 'jd-interview',
    name: 'Job Description Interview',
    icon: Briefcase,
    color: 'cyan',
    route: '/jd-interview',
    category: 'technical',
    status: 'new',
    badge: 'New',
    menus: ['interviews'],
    inHub: true,
    description: 'Paste a job post, see matched and missing skills, then take a test weighted to the role.',
    bestFor: 'Targeting one specific job application.',
    duration: '20–30 min',
    aiCost: 10,
    steps: [
      'Paste the job description and add your resume.',
      'Review matched, partial and missing skills.',
      'Generate a test weighted toward the role.',
      'Read the readiness report before applying.',
    ],
    reportIncludes: ['Skill match estimate', 'Role-weighted score', 'Readiness verdict'],
    tips: ['Paste the full posting, not just the title.', 'Treat match percentages as estimates.'],
    prefill: {},
  },
  {
    id: 'project-deepdive',
    name: 'Project Deep-dive',
    icon: FolderGit2,
    color: 'magenta',
    route: '/project-deepdive',
    category: 'technical',
    status: 'beta',
    badge: 'Beta',
    menus: ['interviews'],
    inHub: true,
    description: 'Pick a resume project and defend purpose, role, design, hard problems, scaling and improvements.',
    bestFor: 'Projects listed on your resume that interviewers will probe.',
    duration: '15–20 min',
    aiCost: 6,
    steps: [
      'Choose a saved resume project.',
      'Answer six focused questions.',
      'Respond to follow-ups on weak spots.',
      'Get a score for every area.',
    ],
    reportIncludes: ['Score per project area', 'Missing details', 'Improvement suggestions'],
    tips: ['Be specific about your own contribution.', 'Mention trade-offs and what you would change.'],
    prefill: {},
  },
  {
    id: 'hr-round',
    name: 'HR Round',
    icon: Handshake,
    color: 'amber',
    route: '/hr-round',
    category: 'behavioral',
    status: 'beta',
    badge: 'Beta',
    menus: ['interviews'],
    inHub: true,
    description: 'Behavioral questions with STAR feedback and an improved answer built only from your facts.',
    bestFor: 'Culture-fit, motivation and teamwork rounds.',
    duration: '10–15 min',
    aiCost: 5,
    steps: [
      'Pick a behavioral prompt.',
      'Answer in your own words.',
      'Compare with STAR feedback.',
      'Retry and compare both attempts.',
    ],
    reportIncludes: ['STAR breakdown', 'Improved sample answer', 'Attempt comparison'],
    tips: ['Use real examples with a measurable result.', 'Keep answers under two minutes.'],
    prefill: {},
  },
  {
    id: 'ai-followup',
    name: 'AI Follow-up Interview',
    icon: MessageSquareMore,
    color: 'violet',
    route: '/followup',
    category: 'technical',
    status: 'ready',
    badge: null,
    menus: ['interviews'],
    inHub: true,
    description: 'A chat-style interview that asks up to two follow-ups per question and gives one hint.',
    bestFor: 'Practising depth and defending your reasoning.',
    duration: '20–30 min',
    aiCost: 12,
    steps: [
      'Choose technologies and a level.',
      'Answer main questions in chat.',
      'Respond to follow-ups and request a hint if stuck.',
      'End the session for an accuracy, depth and clarity report.',
    ],
    reportIncludes: ['Accuracy, depth and clarity', 'Per-question feedback', 'Topics to study'],
    tips: ['Explain the why, not just the what.', 'Use the hint instead of skipping when stuck.'],
    prefill: { level: 'junior', questionCount: 5 },
  },
  {
    id: 'voice-interview',
    name: 'Voice Interview',
    icon: Mic,
    color: 'cyan',
    route: '/voice-interview',
    category: 'behavioral',
    status: 'beta',
    badge: 'Beta',
    menus: ['interviews'],
    inHub: true,
    description: 'Spoken questions and recorded answers with pace and filler-word insights.',
    bestFor: 'Practising how you sound, not only what you know.',
    duration: '15–20 min',
    aiCost: 12,
    steps: [
      'Allow microphone access when prompted.',
      'Listen to the question and record your answer.',
      'Review the transcript and submit.',
      'Read pace and filler-word feedback.',
    ],
    reportIncludes: ['Transcript and answer score', 'Pace and filler words', 'Per-question feedback'],
    tips: ['Find a quiet room.', 'Audio is processed for transcription and is not stored by MockAI.'],
    prefill: { level: 'junior', questionCount: 5 },
  },
  {
    id: 'live-coding',
    name: 'Live Coding Round',
    icon: Code2,
    color: 'lime',
    route: null,
    category: 'coding',
    status: 'coming-soon',
    badge: 'Coming soon',
    menus: ['interviews'],
    inHub: true,
    description: 'A Monaco editor round in JavaScript, Python or Java with visible and hidden tests.',
    bestFor: 'Practising algorithms under a timer.',
    duration: '25–40 min',
    aiCost: 6,
    steps: [
      'Choose a language and problem.',
      'Write and run your solution.',
      'Run hidden tests and fix failures.',
      'Read code-quality feedback.',
    ],
    reportIncludes: ['Test results', 'Complexity feedback', 'Code-quality notes'],
    tips: ['A code sandbox service still needs to be connected.'],
    disabledReason: 'Coding sandbox is not connected yet.',
    prefill: {},
  },
  {
    id: 'resume-proof',
    name: 'Resume Proof Score',
    icon: ShieldCheck,
    color: 'violet',
    route: '/ats',
    category: 'practice',
    status: 'ready',
    badge: null,
    menus: ['practice'],
    inHub: false,
    description: 'Check how your resume parses for real ATS filters and which claims look unproven.',
    bestFor: 'Making sure your resume survives screening.',
    duration: '2–5 min',
    aiCost: 4,
    steps: [
      'Upload a resume or paste a job description.',
      'Read the parse and keyword checks.',
      'Fix the flagged sections.',
      'Re-check to compare scores.',
    ],
    reportIncludes: ['ATS score breakdown', 'Missing keywords', 'Before/after fixes'],
    tips: ['Use the same keywords as the target job.', 'Keep sections clearly labelled.'],
    prefill: {},
  },
  {
    id: 'recommended-practice',
    name: 'Recommended Practice',
    icon: Sparkles,
    color: 'cyan',
    route: '/dashboard',
    hash: '#recommended',
    category: 'practice',
    status: 'ready',
    badge: null,
    menus: ['practice'],
    inHub: false,
    description: 'A short, rule-based plan built from your weakest skills and due reviews.',
    bestFor: 'Deciding what to practise next.',
    duration: 'Varies',
    aiCost: 2,
    steps: [
      'Read the reason attached to each suggestion.',
      'Open one suggestion with its settings pre-filled.',
      'Finish it and check your updated dashboard.',
    ],
    reportIncludes: ['Weakest skills', 'Due reviews', 'A next session suggestion'],
    tips: ['Follow the reason, not the score alone.'],
    prefill: {},
  },
]

export const FEATURE_TONES = {
  violet: {
    text: 'text-violet-300',
    bg: 'bg-violet-400/10',
    border: 'border-violet-400/25',
    solid: 'bg-violet-400',
    gradient: 'from-violet-500/30 via-violet-500/5 to-transparent',
    hex: '#a78bfa',
  },
  cyan: {
    text: 'text-cyan-300',
    bg: 'bg-cyan-400/10',
    border: 'border-cyan-400/25',
    solid: 'bg-cyan-400',
    gradient: 'from-cyan-500/30 via-cyan-500/5 to-transparent',
    hex: '#22d3ee',
  },
  magenta: {
    text: 'text-pink-300',
    bg: 'bg-pink-400/10',
    border: 'border-pink-400/25',
    solid: 'bg-pink-400',
    gradient: 'from-pink-500/30 via-pink-500/5 to-transparent',
    hex: '#f472b6',
  },
  lime: {
    text: 'text-lime-300',
    bg: 'bg-lime-400/10',
    border: 'border-lime-400/25',
    solid: 'bg-lime-400',
    gradient: 'from-lime-500/30 via-lime-500/5 to-transparent',
    hex: '#a3e635',
  },
  amber: {
    text: 'text-amber-300',
    bg: 'bg-amber-400/10',
    border: 'border-amber-400/25',
    solid: 'bg-amber-400',
    gradient: 'from-amber-500/30 via-amber-500/5 to-transparent',
    hex: '#fbbf24',
  },
  rose: {
    text: 'text-rose-300',
    bg: 'bg-rose-400/10',
    border: 'border-rose-400/25',
    solid: 'bg-rose-400',
    gradient: 'from-rose-500/30 via-rose-500/5 to-transparent',
    hex: '#fb7185',
  },
}

export const featureTone = (feature) => FEATURE_TONES[feature?.color] || FEATURE_TONES.violet

export const getFeature = (id) => FEATURES.find(feature => feature.id === id) || null

export const featuresForMenu = (menu) => FEATURES.filter(feature => feature.menus?.includes(menu))

export const hubFeatures = () => FEATURES.filter(feature => feature.inHub)

export const isFeatureAvailable = (feature) => Boolean(feature && feature.route && feature.status !== 'coming-soon')

export const statusLabel = (feature) => {
  if (!feature) return ''
  if (feature.status === 'coming-soon') return 'Coming soon'
  return feature.badge || ''
}

/** Build a route string with optional prefill query params. */
export const featureTo = (feature, prefill = null) => {
  if (!feature?.route) return null
  const params = new URLSearchParams()
  const values = prefill || feature.prefill || {}
  Object.entries(values).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value))
  })
  const query = params.toString()
  return `${feature.route}${query ? `?${query}` : ''}${feature.hash && !query ? feature.hash : ''}`
}

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { id: 'interviews', label: 'Interviews', menu: 'interviews', icon: Compass },
  { id: 'practice', label: 'Practice', menu: 'practice', to: '/practice', icon: Brain },
  { id: 'history', label: 'History', to: '/history', icon: History },
  { id: 'profile', label: 'Profile', to: '/profile', icon: User },
]

export const BOTTOM_TABS = [
  { id: 'dashboard', label: 'Home', to: '/dashboard', icon: Home },
  { id: 'interviews', label: 'Interviews', icon: Compass, menu: 'interviews' },
  { id: 'practice', label: 'Practice', to: '/practice', icon: Brain, badgeKey: 'practice' },
  { id: 'history', label: 'History', to: '/history', icon: History },
  { id: 'profile', label: 'Profile', to: '/profile', icon: User },
]

export const PRACTICE_MISTAKE_ID = 'practice-mistakes'

/** Command-palette entries derived from the same feature config. */
export const featureCommands = () => FEATURES.map(feature => ({
  id: `feature-${feature.id}`,
  label: feature.status === 'coming-soon' ? `${feature.name} (coming soon)` : feature.name,
  group: 'Features',
  icon: feature.icon,
  keywords: `${feature.category} ${feature.description}`,
  disabled: !isFeatureAvailable(feature),
  path: feature.route,
  prefill: feature.prefill,
  feature,
}))
