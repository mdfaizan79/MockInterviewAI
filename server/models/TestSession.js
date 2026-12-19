import mongoose from 'mongoose'

const questionSchema = new mongoose.Schema({
  id:             Number,
  question:       String,
  type:           { type: String, enum: ['mcq', 'true_false', 'fill_blank', 'short_answer', 'code_output'] },
  tech:           String,
  difficulty:     { type: String, enum: ['easy', 'medium', 'hard'] },
  options:        [String],           // A) ... B) ... etc. null for non-MCQ
  correctAnswer:  String,
  explanation:    String,
  whyOthersWrong: mongoose.Schema.Types.Mixed,
  realWorldContext: String,
  topicsToStudy:  [String],
  resources:      [String],
  // Only set on Resume Proof questions. Depth 1 = fundamentals, 2 = applied,
  // 3 = production edge cases.
  proofSkill:     String,
  proofDepth:     Number,
})

const userAnswerSchema = new mongoose.Schema({
  questionId:  Number,
  answer:      String,
  timeTaken:   Number,  // seconds
  flagged:     { type: Boolean, default: false },
})

const questionResultSchema = new mongoose.Schema({
  questionId:   Number,
  correct:      Boolean,
  partialScore: { type: Number, default: 0 },
  aiEvaluation: mongoose.Schema.Types.Mixed, // for short answers
})

const skillProofSchema = new mongoose.Schema({
  skill:      String,
  label:      { type: String, enum: ['Proven', 'Shaky', 'Not Shown'] },
  percentage: Number,
  correct:    Number,
  total:      Number,
  answered:   Number,
  reason:     String,
  tip:        String,
  depthBreakdown: [mongoose.Schema.Types.Mixed],
}, { _id: false })

const testSessionSchema = new mongoose.Schema({
  // Sessions created while logged in are linked to the account that owns them.
  // Guest sessions leave this undefined so the existing no-signup flow works.
  user:            { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  resumeText:      String,
  resumeSummary:   String,
  resumeSkills:    [String],
  candidateName:   String,
  candidateExp:    String,
  candidateEdu:    String,
  selectedStacks:  [String],
  // Resume skills the user chose to verify with depth questions.
  proofSkills:     [String],
  difficulty: {
    easy:   { type: Number, default: 30 },
    medium: { type: Number, default: 50 },
    hard:   { type: Number, default: 20 },
  },
  questionCount:   { type: Number, default: 10 },
  questionTypes:   [String],
  timeLimit:       { type: Number, default: 900 }, // seconds
  level:           { type: String, default: 'junior' },
  tone:            { type: String, default: 'technical' },
  questions:       [questionSchema],
  userAnswers:     [userAnswerSchema],
  results: {
    totalScore:        Number,
    maxScore:          Number,
    percentage:        Number,
    timeTaken:         Number,
    categoryScores:    mongoose.Schema.Types.Mixed,
    difficultyScores:  mongoose.Schema.Types.Mixed,
    typeScores:        mongoose.Schema.Types.Mixed,
    questionResults:   [questionResultSchema],
    skillProofs:       [skillProofSchema],
  },
  improvementPlan: String,
  badges:          [mongoose.Schema.Types.Mixed],
  status: {
    type: String,
    enum: ['configured', 'in_progress', 'submitted', 'evaluated', 'failed'],
    default: 'configured',
  },
  evaluationError: String,
  // Durable evaluation job state. Status stays 'submitted' until evaluation
  // finishes; a worker claims the job with a heartbeat so a restart or a
  // second instance can safely resume stale work.
  totalTimeTaken: Number,
  evaluationAttempts: { type: Number, default: 0 },
  evaluationStartedAt: Date,
  evaluationHeartbeatAt: Date,
  evaluationWorker: String,
  createdAt:   { type: Date, default: Date.now },
  submittedAt: Date,
  evaluatedAt: Date,
})

testSessionSchema.index({ user: 1, createdAt: -1 })
testSessionSchema.index({ status: 1, evaluationHeartbeatAt: 1 })

export default mongoose.model('TestSession', testSessionSchema)
