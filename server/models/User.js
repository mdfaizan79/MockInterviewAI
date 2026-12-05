import mongoose from 'mongoose'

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
    lastLoginAt: Date,
  },
  { timestamps: true, minimize: false },
)

userSchema.pre('validate', function ensureIdentifier(next) {
  if (!this.email && !this.mobile) {
    return next(new Error('A user needs an email or mobile number'))
  }
  next()
})

export default mongoose.model('User', userSchema)
