import mongoose from 'mongoose'

const issueSchema = new mongoose.Schema({
  id: String,
  priority: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' },
  category: String,
  title: String,
  what: String,
  why: String,
  fix: String,
}, { _id: false })

const exampleSchema = new mongoose.Schema({
  before: String,
  after: String,
  note: String,
}, { _id: false })

const changeSchema = new mongoose.Schema({
  id: String,
  section: String,
  before: String,
  after: String,
  reason: String,
  status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' },
}, { _id: false })

const atsReportSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  fileName: { type: String, default: '' },
  fileType: { type: String, enum: ['pdf', 'docx', 'unknown'], default: 'unknown' },
  jobDescription: { type: String, default: '' },
  targetRole: { type: String, default: '' },
  extractedText: { type: String, default: '' }, // bounded
  overallScore: { type: Number, default: 0 },
  verdict: { type: String, enum: ['ATS Friendly', 'Needs Improvement', 'Not ATS Friendly'], default: 'Not ATS Friendly' },
  verdictNote: { type: String, default: '' },
  scoreBreakdown: {
    parsing: { score: { type: Number, default: 0 }, max: { type: Number, default: 30 }, details: [String] },
    sections: { score: { type: Number, default: 0 }, max: { type: Number, default: 20 }, details: [String] },
    keywords: { score: { type: Number, default: 0 }, max: { type: Number, default: 25 }, details: [String], matched: [String], missing: [String], skipped: { type: Boolean, default: false }, mode: { type: String, default: 'none' } },
    content: { score: { type: Number, default: 0 }, max: { type: Number, default: 25 }, details: [String] },
  },
  issues: [issueSchema],
  beforeAfterExamples: [exampleSchema],
  suggestions: [String],
  draft: {
    text: { type: String, default: '' },
    changes: [changeSchema],
    generatedAt: Date,
  },
  previousScore: { type: Number, default: null },
  lastCheckedAt: { type: Date, default: Date.now },
}, { timestamps: true })

atsReportSchema.index({ user: 1, createdAt: -1 })
atsReportSchema.index({ user: 1, lastCheckedAt: -1 })

export default mongoose.model('ATSReport', atsReportSchema)
