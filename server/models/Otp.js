import mongoose from 'mongoose'

/**
 * One active OTP per identifier. A new request replaces the previous code,
 * and MongoDB's TTL index removes expired documents automatically.
 */
const otpSchema = new mongoose.Schema(
  {
    identifier: { type: String, required: true, unique: true, index: true },
    channel:    { type: String, enum: ['email', 'sms'], required: true },
    otpHash:    { type: String, required: true },
    salt:       { type: String, required: true },
    attempts:   { type: Number, default: 0 },
    expiresAt:  { type: Date, required: true, index: { expires: 0 } },
    lastSentAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
)

export default mongoose.model('Otp', otpSchema)
