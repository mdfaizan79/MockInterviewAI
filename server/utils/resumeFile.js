import { GoogleGenerativeAI } from '@google/generative-ai'
import fs from 'fs'
import path from 'path'

export const getGeminiModel = (modelName = process.env.GEMINI_MODEL || 'gemini-3.6-flash') => {
  if (!process.env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is not configured on the server')
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
  return genAI.getGenerativeModel({ model: modelName })
}

export const parseJSON = (text) => {
  const cleaned = String(text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
  const start = cleaned.indexOf('{')
  const end = cleaned.lastIndexOf('}')
  if (start < 0 || end < start) throw new Error('The AI returned an invalid JSON response. Please try again.')
  return JSON.parse(cleaned.slice(start, end + 1))
}

export const withTimeout = (promise, ms, message) => new Promise((resolve, reject) => {
  // Never let an AI call outlive the host's request timeout.
  const cap = Math.max(5000, Number(process.env.GEMINI_TIMEOUT_MS) || 110000)
  const timer = setTimeout(() => reject(new Error(message)), Math.min(ms, cap))
  timer.unref?.()
  promise.then(
    value => { clearTimeout(timer); resolve(value) },
    error => { clearTimeout(timer); reject(error) },
  )
})

export const asText = (value, fallback = '') =>
  typeof value === 'string' && value.trim() ? value.trim() : fallback

export const asList = (value) =>
  Array.isArray(value)
    ? value.map(item => String(item).trim()).filter(Boolean)
    : []

export const isPdfBuffer = (buffer) =>
  Boolean(buffer && buffer.length >= 4 && buffer.subarray(0, 4).toString('utf8') === '%PDF')

// A DOCX is a ZIP archive (PK\x03\x04) that contains a word/ document part
// or the OOXML content-types manifest. This rejects renamed images/ZIPs.
export const isZipBuffer = (buffer) =>
  Boolean(buffer?.length >= 4 && buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04)

export const isDocxBuffer = (buffer) => {
  if (!isZipBuffer(buffer)) return false
  const probe = buffer.toString('latin1')
  return probe.includes('word/document.xml') || probe.includes('[Content_Types].xml')
}

/** Returns 'pdf' | 'docx' | null based on file content (magic bytes), not name. */
export const detectResumeType = (buffer) => {
  if (isPdfBuffer(buffer)) return 'pdf'
  if (isDocxBuffer(buffer)) return 'docx'
  return null
}

const fileBuffer = (file) => {
  if (Buffer.isBuffer(file?.buffer)) return file.buffer
  if (file?.path) return fs.readFileSync(file.path)
  return Buffer.alloc(0)
}

/**
 * Validate the upload by content. Memory storage is used everywhere, but a
 * path fallback is kept so existing callers/tests keep working.
 */
export const assertValidResumeFile = (file) => {
  const ext = path.extname(file?.originalname || '').toLowerCase()
  const buffer = fileBuffer(file)
  const detected = detectResumeType(buffer)

  if (!detected) {
    throw Object.assign(new Error('The uploaded file is not a valid PDF or DOCX document.'), { status: 422 })
  }
  if (ext === '.pdf' && detected !== 'pdf') {
    throw Object.assign(new Error('The uploaded file is not a valid PDF document.'), { status: 422 })
  }
  if (ext === '.docx' && detected !== 'docx') {
    throw Object.assign(new Error('The uploaded file is not a valid DOCX document.'), { status: 422 })
  }
  return buffer
}

export const getResumeFileType = (file) => detectResumeType(fileBuffer(file)) || 'unknown'

export const extractTextFromUpload = async (file) => {
  const ext = path.extname(file?.originalname || '').toLowerCase()
  const buffer = fileBuffer(file)
  const detected = detectResumeType(buffer) || (ext === '.pdf' ? 'pdf' : ext === '.docx' ? 'docx' : 'unknown')

  if (detected === 'pdf') {
    // Import the parser entry directly: pdf-parse's package index reads a
    // bundled test file at import time, which breaks in production installs.
    const { default: pdfParse } = await import('pdf-parse/lib/pdf-parse.js')
    const data = await withTimeout(
      pdfParse(buffer),
      30000,
      'Reading the PDF took too long. Please upload a smaller, text-based PDF.',
    )
    return {
      text: data.text || '',
      meta: { type: 'pdf', pages: data.numpages || 0, info: data.info || null },
    }
  }

  if (detected === 'docx') {
    const mammoth = await import('mammoth')
    const result = await withTimeout(
      mammoth.extractRawText({ buffer }),
      30000,
      'Reading the DOCX file took too long. Please try another file.',
    )
    return {
      text: result.value || '',
      meta: { type: 'docx', messages: result.messages || [] },
    }
  }

  return { text: '', meta: { type: 'unknown' } }
}

export const cleanupUploadedFile = (filePath) => {
  if (!filePath) return
  fs.unlink(filePath, () => {})
}

export const normalizeExtractedText = (rawText) =>
  String(rawText || '').replace(/\u0000/g, ' ').replace(/\s+/g, ' ').trim()
