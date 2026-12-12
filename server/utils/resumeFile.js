import { GoogleGenerativeAI } from '@google/generative-ai'
import fs from 'fs'
import path from 'path'

export const getGeminiModel = (modelName = process.env.GEMINI_MODEL || 'gemini-2.5-flash') => {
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
  const timer = setTimeout(() => reject(new Error(message)), ms)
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

export const isPdfBuffer = (buffer) => buffer?.slice(0, 4).toString('utf8') === '%PDF'
export const isZipBuffer = (buffer) => buffer?.length >= 4 && buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04

export const assertValidResumeFile = (file) => {
  const ext = path.extname(file.originalname).toLowerCase()
  const buffer = fs.readFileSync(file.path)
  if (ext === '.pdf' && !isPdfBuffer(buffer)) {
    throw Object.assign(new Error('The uploaded file is not a valid PDF document.'), { status: 422 })
  }
  if (ext === '.docx' && !isZipBuffer(buffer)) {
    throw Object.assign(new Error('The uploaded file is not a valid DOCX document.'), { status: 422 })
  }
  return buffer
}

export const extractTextFromUpload = async (file) => {
  const ext = path.extname(file.originalname).toLowerCase()

  if (ext === '.pdf') {
    const { default: pdfParse } = await import('pdf-parse/lib/pdf-parse.js')
    const buffer = fs.readFileSync(file.path)
    const data = await withTimeout(
      pdfParse(buffer),
      30000,
      'Reading the PDF took too long. Please upload a smaller, text-based PDF.',
    )
    return { text: data.text || '', meta: { pages: data.numpages || 0, info: data.info || null } }
  }

  if (ext === '.docx') {
    const mammoth = await import('mammoth')
    const result = await withTimeout(
      mammoth.extractRawText({ path: file.path }),
      30000,
      'Reading the DOCX file took too long. Please try another file.',
    )
    return { text: result.value || '', meta: { messages: result.messages || [] } }
  }

  return { text: '', meta: {} }
}

export const cleanupUploadedFile = (filePath) => {
  if (!filePath) return
  fs.unlink(filePath, () => {})
}

export const normalizeExtractedText = (rawText) =>
  String(rawText || '').replace(/\u0000/g, ' ').replace(/\s+/g, ' ').trim()
