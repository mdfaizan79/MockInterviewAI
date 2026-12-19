import mongoose from 'mongoose'

const fillerWordSchema = new mongoose.Schema({
  word: { type: String, required: true },
  count: { type: Number, default: 0 },
}, { _id: false })

const turnSchema = new mongoose.Schema({
  questionId: { type: Number, required: true },
  mainQuestion: { type: String, default: '' },
  kind: { type: String, enum: ['main', 'followup'], required: true },
  question: { type: String, required: true },
  answer: { type: String, default: '' },
  hintUsed: { type: Boolean, default: false },
  skipped: { type: Boolean, default: false },
  // Voice metadata. Audio itself is never sent to this server.
  mode: { type: String, enum: ['voice', 'typed'], default: 'typed' },
  edited: { type: Boolean, default: false },
  durationSec: { type: Number, default: 0 },
  wpm: { type: Number, default: 0 },
  fillerCount: { type: Number, default: 0 },
  fillerWords: { type: [fillerWordSchema], default: [] },
  createdAt: { type: Date, default: Date.now },
}, { _id: false })

const mainQuestionSchema = new mongoose.Schema({
  id: { type: Number, required: true },
  question: { type: String, required: true },
  tech: { type: String, default: 'General' },
}, { _id: false })

const perQuestionReportSchema = new mongoose.Schema({
  questionId: Number,
  question: String,
  score: { accuracy: Number, depth: Number, clarity: Number },
  feedback: String,
  betterAnswer: String,
}, { _id: false })

const followUpInterviewSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  technologies: { type: [String], default: [] },
  level: { type: String, default: 'junior' },
  mainQuestionCount: { type: Number, default: 5 },
  status: { type: String, enum: ['in_progress', 'completed'], default: 'in_progress' },
  // Set when the AI is too slow to decide on a follow-up. The interview keeps
  // going with main questions instead of making every answer wait again.
  followUpsPaused: { type: Boolean, default: false },
  mainQuestions: { type: [mainQuestionSchema], default: [] },
  turns: { type: [turnSchema], default: [] },
  current: {
    mainIndex: { type: Number, default: 0 }, // index in mainQuestions
    followupCount: { type: Number, default: 0 }, // followups asked for current main question
    pendingQuestionId: { type: Number, default: 1 },
    pendingKind: { type: String, enum: ['main', 'followup'], default: 'main' },
    pendingQuestion: { type: String, default: '' },
    done: { type: Boolean, default: false },
  },
  report: {
    accuracy: { type: Number, default: 0 },
    depth: { type: Number, default: 0 },
    clarity: { type: Number, default: 0 },
    overallFeedback: { type: String, default: '' },
    perQuestion: { type: [perQuestionReportSchema], default: [] },
    topicsToStudy: { type: [String], default: [] },
  },
  completedAt: Date,
}, { timestamps: true })

followUpInterviewSchema.index({ user: 1, createdAt: -1 })
followUpInterviewSchema.index({ user: 1, status: 1 })

export default mongoose.model('FollowUpInterview', followUpInterviewSchema)
