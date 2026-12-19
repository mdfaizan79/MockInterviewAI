import test from 'node:test'
import assert from 'node:assert/strict'
import { assertValidResumeFile, detectResumeType } from '../utils/resumeFile.js'

const pdf = () => Buffer.from('%PDF-1.4\n%fake pdf for unit test\n')
const docx = () => Buffer.concat([
  Buffer.from([0x50, 0x4b, 0x03, 0x04]),
  Buffer.from('fake zip with word/document.xml entry'),
])
const upload = (originalname, buffer) => ({ originalname, buffer, size: buffer.length })

test('detects PDF and DOCX by magic bytes rather than filename', () => {
  assert.equal(detectResumeType(pdf()), 'pdf')
  assert.equal(detectResumeType(docx()), 'docx')
  assert.equal(detectResumeType(Buffer.from([0x89, 0x50, 0x4e, 0x47])), null)
  assert.equal(detectResumeType(Buffer.from('plain text')), null)
})

test('accepts valid PDF/DOCX uploads (including mismatched extension case)', () => {
  assert.equal(assertValidResumeFile(upload('resume.pdf', pdf())).length > 0, true)
  assert.equal(assertValidResumeFile(upload('RESUME.PDF', pdf())).length > 0, true)
  assert.equal(assertValidResumeFile(upload('resume.docx', docx())).length > 0, true)
})

test('rejects renamed images, text and extension/content mismatches', () => {
  assert.throws(() => assertValidResumeFile(upload('resume.pdf', Buffer.from('not a pdf'))), { status: 422 })
  assert.throws(() => assertValidResumeFile(upload('resume.pdf', docx())), { status: 422 })
  assert.throws(() => assertValidResumeFile(upload('resume.docx', pdf())), { status: 422 })
  assert.throws(() => assertValidResumeFile(upload('resume.docx', Buffer.concat([
    Buffer.from([0x50, 0x4b, 0x03, 0x04]),
    Buffer.from('plain zip without ooxml manifest'),
  ]))), { status: 422 })
})
