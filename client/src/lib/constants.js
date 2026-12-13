export const APP_NAME = 'MockAI'
export const APP_TAGLINE = 'AI Interview Studio'

export const TECH_GROUPS = {
  Frontend: ['React', 'Vue', 'Angular', 'Next.js', 'HTML/CSS', 'TypeScript'],
  Backend: ['Node.js', 'Express', 'Django', 'FastAPI', 'Spring Boot', 'Go'],
  Database: ['MongoDB', 'MySQL', 'PostgreSQL', 'Redis', 'Elasticsearch'],
  DevOps: ['Docker', 'Kubernetes', 'AWS', 'CI/CD', 'Linux', 'Terraform'],
  Languages: ['Python', 'Java', 'JavaScript', 'C++', 'Rust'],
  'AI / ML': ['TensorFlow', 'PyTorch', 'Scikit-learn', 'NLP', 'LangChain'],
}

export const ALL_TECHS = Object.values(TECH_GROUPS).flat()

export const LEVELS = [
  { id: 'fresher', label: 'Fresher', sub: '0–1 year', desc: 'Fundamentals and core concepts', icon: '🌱' },
  { id: 'junior', label: 'Junior', sub: '1–3 years', desc: 'Core concepts and problem solving', icon: '⚡' },
  { id: 'mid', label: 'Mid-level', sub: '3–5 years', desc: 'Depth and architectural thinking', icon: '🧠' },
  { id: 'senior', label: 'Senior', sub: '5+ years', desc: 'System design and advanced depth', icon: '🚀' },
]

export const QUESTION_TYPES = [
  { id: 'mcq', label: 'Multiple choice', short: 'MCQ', sub: 'One best answer', icon: 'ListChecks' },
  { id: 'true_false', label: 'True / False', short: 'T/F', sub: 'Quick concept checks', icon: 'ToggleLeft' },
  { id: 'fill_blank', label: 'Fill in the blank', short: 'Fill', sub: 'Complete the code or phrase', icon: 'TextCursorInput' },
  { id: 'short_answer', label: 'Short answer', short: 'Explain', sub: 'AI-graded explanation', icon: 'MessageSquareText' },
  { id: 'code_output', label: 'Code output', short: 'Output', sub: 'Predict what runs', icon: 'TerminalSquare' },
]

export const QUESTION_COUNTS = [10, 15, 20]

export const TIME_PER_QUESTION = [
  { value: 60, label: '60s' },
  { value: 90, label: '90s' },
  { value: 120, label: '2 min' },
]

export const INTERVIEW_STYLES = [
  { id: 'campus', label: 'Campus / Entry', desc: 'Friendly, fundamentals-first screening', icon: 'GraduationCap' },
  { id: 'technical', label: 'Technical', desc: 'Balanced engineering interview', icon: 'Code2' },
  { id: 'senior', label: 'Senior / Architect', desc: 'Trade-offs, depth, and system thinking', icon: 'Network' },
  { id: 'faang', label: 'FAANG style', desc: 'Precise, high-signal, edge-case heavy', icon: 'Building2' },
]

export const DIFFICULTY_PRESETS = [
  { id: 'balanced', label: 'Balanced', sub: '30 / 50 / 20', value: { easy: 30, medium: 50, hard: 20 } },
  { id: 'easy', label: 'Easy focus', sub: '50 / 40 / 10', value: { easy: 50, medium: 40, hard: 10 } },
  { id: 'hard', label: 'Hard focus', sub: '15 / 35 / 50', value: { easy: 15, medium: 35, hard: 50 } },
]

export const PROOF_LABELS = {
  proven: 'Proven',
  shaky: 'Shaky',
  notShown: 'Not Shown',
}

export const PROOF_TONES = {
  Proven: { color: '#a3e635', surface: 'rgba(163,230,53,.08)', border: 'rgba(163,230,53,.26)', icon: 'ShieldCheck' },
  Shaky: { color: '#fbbf24', surface: 'rgba(251,191,36,.08)', border: 'rgba(251,191,36,.26)', icon: 'ShieldAlert' },
  'Not Shown': { color: '#94a3b8', surface: 'rgba(148,163,184,.06)', border: 'rgba(148,163,184,.2)', icon: 'ShieldX' },
}

export const COUNTRY_CODES = [
  { code: '+91', country: 'IN', label: 'India' },
  { code: '+1', country: 'US', label: 'United States' },
  { code: '+44', country: 'GB', label: 'United Kingdom' },
  { code: '+61', country: 'AU', label: 'Australia' },
  { code: '+971', country: 'AE', label: 'UAE' },
  { code: '+65', country: 'SG', label: 'Singapore' },
  { code: '+49', country: 'DE', label: 'Germany' },
  { code: '+33', country: 'FR', label: 'France' },
]

export const STORAGE_KEYS = {
  wizard: 'mockai_wizard_v2',
  test: (sessionId) => `mockai_test_v2_${sessionId}`,
  lastConfig: 'mockai_last_config',
  roadmap: (sessionId) => `mockai_roadmap_${sessionId}`,
  guestResume: 'mockai_guest_resume',
}

export const RESUME_ACCEPTED = ['.pdf', '.docx']
export const RESUME_MAX_BYTES = 5 * 1024 * 1024
