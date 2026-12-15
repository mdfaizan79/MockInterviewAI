import mongoose from 'mongoose'

const projectSnapshotSchema = new mongoose.Schema({
  name: { type: String, trim: true, maxlength: 120, default: '' },
  description: { type: String, trim: true, maxlength: 800, default: '' },
  tech: { type: [String], default: [] },
}, { _id: false })

const answersSchema = new mongoose.Schema({
  purpose: { type: String, trim: true, maxlength: 2000, default: '' },
  role: { type: String, trim: true, maxlength: 2000, default: '' },
  design: { type: String, trim: true, maxlength: 2000, default: '' },
  hard_problem: { type: String, trim: true, maxlength: 2000, default: '' },
  scaling: { type: String, trim: true, maxlength: 2000, default: '' },
  improvements: { type: String, trim: true, maxlength: 2000, default: '' },
}, { _id: false })

const followUpAnswerSchema = new mongoose.Schema({
  question: { type: String, trim: true, maxlength: 300, default: '' },
  area: { type: String, trim: true, maxlength: 40, default: '' },
  answer: { type: String, trim: true, maxlength: 2000, default: '' },
}, { _id: false })

const areaReportSchema = new mongoose.Schema({
  area: { type: String, trim: true, maxlength: 40, required: true },
  label: { type: String, trim: true, maxlength: 80, default: '' },
  score: { type: Number, min: 0, max: 100, default: 0 },
  verdict: { type: String, trim: true, maxlength: 20, default: 'Partial' },
  feedback: { type: String, trim: true, maxlength: 500, default: '' },
  missing: { type: [String], default: [] },
  improve: { type: String, trim: true, maxlength: 400, default: '' },
}, { _id: false })

const reportSchema = new mongoose.Schema({
  overallScore: { type: Number, min: 0, max: 100, default: 0 },
  summary: { type: String, trim: true, maxlength: 700, default: '' },
  areaReports: { type: [areaReportSchema], default: [] },
  weakPoints: { type: [String], default: [] },
  improvements: { type: [String], default: [] },
}, { _id: false })

const projectDeepDiveReportSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    project: { type: projectSnapshotSchema, default: () => ({}) },
    answers: { type: answersSchema, default: () => ({}) },
    followUpAnswers: { type: [followUpAnswerSchema], default: [] },
    report: { type: reportSchema, default: () => ({}) },
  },
  { timestamps: true, minimize: false },
)

projectDeepDiveReportSchema.index({ user: 1, createdAt: -1 })

export default mongoose.model('ProjectDeepDiveReport', projectDeepDiveReportSchema)
