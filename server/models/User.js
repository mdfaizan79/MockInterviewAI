import mongoose from 'mongoose'

const linkSchema = new mongoose.Schema({
  github: { type: String, trim: true, maxlength: 200, default: '' },
  linkedin: { type: String, trim: true, maxlength: 200, default: '' },
  portfolio: { type: String, trim: true, maxlength: 200, default: '' },
}, { _id: false })

const projectItemSchema = new mongoose.Schema({
  name: { type: String, trim: true, maxlength: 120, default: '' },
  description: { type: String, trim: true, maxlength: 500, default: '' },
  tech: { type: [String], default: [] },
}, { _id: false })

const savedResumeSchema = new mongoose.Schema({
  fileName: { type: String, trim: true, maxlength: 160, default: '' },
  uploadedAt: { type: Date },
  name: { type: String, trim: true, maxlength: 120, default: '' },
  experience: { type: String, trim: true, maxlength: 120, default: '' },
  education: { type: String, trim: true, maxlength: 240, default: '' },
  skills: { type: [String], default: [] },
  projects: { type: Number, default: 0 },
  projectItems: { type: [projectItemSchema], default: [] },
  companies: { type: [String], default: [] },
  summary: { type: String, trim: true, maxlength: 1200, default: '' },
  rawText: { type: String, maxlength: 6000, default: '' },
}, { _id: false })

const userSchema = new mongoose.Schema(
  {
    name:   { type: String, trim: true, maxlength: 80, default: 'Candidate' },
    // A user is created from either an email or a mobile number, so both
    // identifiers are optional individually but at least one is required.
    email:  { type: String, trim: true, lowercase: true, sparse: true, unique: true },
    mobile: { type: String, trim: true, sparse: true, unique: true },
    // Stored as an emoji sticker or an image URL so the avatar needs no upload.
    avatar: { type: String, trim: true, maxlength: 500, default: '🧑‍💻' },
    skills: { type: [String], default: [] },
    bio: { type: String, trim: true, maxlength: 500, default: '' },
    education: { type: String, trim: true, maxlength: 200, default: '' },
    experience: { type: String, trim: true, maxlength: 120, default: '' },
    targetRole: { type: String, trim: true, maxlength: 120, default: '' },
    links: { type: linkSchema, default: () => ({}) },
    savedResume: { type: savedResumeSchema, default: null },
    weeklyGoal: { type: Number, min: 1, max: 20, default: 3 },
    // Incremented on logout to invalidate previously issued JWTs.
    tokenVersion: { type: Number, default: 0 },
    lastLoginAt: Date,
  },
  { timestamps: true, minimize: false },
)

userSchema.pre('validate', function ensureIdentifier() {
  if (!this.email && !this.mobile) {
    throw new Error('A user needs an email or mobile number')
  }
})

export default mongoose.model('User', userSchema)
