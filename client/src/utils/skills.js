// Keep this in sync with server/utils/skills.js. The client uses it to show
// which resume skills can be verified before the test is generated.
const SKILL_ALIASES = {
  react: 'react',
  reactjs: 'react',
  node: 'nodejs',
  nodejs: 'nodejs',
  next: 'nextjs',
  nextjs: 'nextjs',
  vue: 'vue',
  vuejs: 'vue',
  angular: 'angular',
  angularjs: 'angular',
  js: 'javascript',
  javascript: 'javascript',
  ts: 'typescript',
  typescript: 'typescript',
  html: 'htmlcss',
  css: 'htmlcss',
  htmlcss: 'htmlcss',
  express: 'express',
  expressjs: 'express',
  mongo: 'mongodb',
  mongodb: 'mongodb',
  postgres: 'postgresql',
  postgresql: 'postgresql',
  mysql: 'mysql',
  redis: 'redis',
  elasticsearch: 'elasticsearch',
  docker: 'docker',
  kubernetes: 'kubernetes',
  k8s: 'kubernetes',
  aws: 'aws',
  amazonwebservices: 'aws',
  cicd: 'cicd',
  linux: 'linux',
  terraform: 'terraform',
  python: 'python',
  java: 'java',
  golang: 'go',
  go: 'go',
  rust: 'rust',
  cpp: 'cpp',
  'c++': 'cpp',
  cplusplus: 'cpp',
  csharp: 'csharp',
  'c#': 'csharp',
  tensorflow: 'tensorflow',
  pytorch: 'pytorch',
  scikitlearn: 'scikitlearn',
  sklearn: 'scikitlearn',
  nlp: 'nlp',
  langchain: 'langchain',
  springboot: 'springboot',
  django: 'django',
  fastapi: 'fastapi',
}

export const MAX_PROOF_SKILLS = 6

export const canonicalSkill = (value) => {
  const compact = String(value ?? '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9+#]+/g, '')
  if (!compact) return ''
  return SKILL_ALIASES[compact] || compact
}

const asList = (value) =>
  Array.isArray(value)
    ? value.map(item => String(item).trim()).filter(Boolean)
    : []

export const matchProofSkills = (resumeSkills, selectedStacks) => {
  const claimed = new Set(asList(resumeSkills).map(canonicalSkill).filter(Boolean))
  return [...new Set(asList(selectedStacks))]
    .filter(stack => claimed.has(canonicalSkill(stack)))
}

export const proofCapacity = (questionCount) => {
  const total = Math.min(30, Math.max(1, Number(questionCount) || 10))
  const generalReserve = total >= 6 ? 2 : 0
  return Math.max(0, Math.min(MAX_PROOF_SKILLS, Math.floor((total - generalReserve) / 2)))
}

export const proofDepthCount = (questionCount, skillCount) => {
  const total = Math.min(30, Math.max(1, Number(questionCount) || 10))
  const count = Math.max(0, Number(skillCount) || 0)
  if (!count) return 0
  const generalReserve = total >= 6 ? 2 : 0
  return total - count * 3 >= generalReserve ? 3 : 2
}
