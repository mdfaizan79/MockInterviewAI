import mongoose from 'mongoose'

const turnSchema = new mongoose.Schema({
  questionId: { type: Number, required: true },
  mainQuestion: { type: String, default: '' },
  kind: { type: String, enum: ['main', 'followup'], required: true },
  question: { type: String, required: true },
  answer: { type: String, default: '' },
  hintUsed: { type: Boolean, default: false },
  skipped: { type: Boolean, default: false },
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

export default mongoose.model('FollowUpInterview', followUpInterviewSchema)
