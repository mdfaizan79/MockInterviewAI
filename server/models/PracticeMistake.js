import mongoose from 'mongoose'

const reviewHistorySchema = new mongoose.Schema({
  reviewedAt: { type: Date, default: Date.now },
  correct: { type: Boolean, required: true },
  userAnswer: { type: String, default: '' },
}, { _id: false })

const practiceMistakeSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  fingerprint: { type: String, required: true },
  sourceSession: { type: mongoose.Schema.Types.ObjectId, ref: 'TestSession' },
  questionId: { type: Number },
  question: { type: String, required: true },
  type: { type: String, default: '' },
  tech: { type: String, default: 'General' },
  difficulty: { type: String, default: 'medium' },
  options: { type: [String], default: [] },
  correctAnswer: { type: String, default: '' },
  explanation: { type: String, default: '' },
  whyOthersWrong: { type: mongoose.Schema.Types.Mixed, default: null },
  realWorldContext: { type: String, default: '' },
  topicsToStudy: { type: [String], default: [] },
  resources: { type: [String], default: [] },

  // status: 'active' | 'learned'
  status: { type: String, enum: ['active', 'learned'], default: 'active' },
  // how many correct reviews in a row (resets on wrong)
  correctStreak: { type: Number, default: 0 },
  // total successful review completions (for scheduling steps)
  correctCount: { type: Number, default: 0 },
  // whether the final refresher (7 days after learned) is pending/done
  refresherDone: { type: Boolean, default: false },

  // scheduling (Asia/Kolkata date string YYYY-MM-DD)
  dueDate: { type: String, required: true },
  lastReviewedAt: { type: Date, default: null },
  lastResult: { type: String, enum: ['correct', 'wrong', null], default: null },
  lastAnswer: { type: String, default: '' },

  // source flags
  wasWrong: { type: Boolean, default: false },
  wasUnanswered: { type: Boolean, default: false },
  wasFlagged: { type: Boolean, default: false },

  reviewHistory: { type: [reviewHistorySchema], default: [] },
}, { timestamps: true })

practiceMistakeSchema.index({ user: 1, fingerprint: 1 }, { unique: true })
practiceMistakeSchema.index({ user: 1, status: 1, dueDate: 1 })
practiceMistakeSchema.index({ user: 1, tech: 1, difficulty: 1 })

export default mongoose.model('PracticeMistake', practiceMistakeSchema)
