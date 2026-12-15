import test from 'node:test'
import assert from 'node:assert/strict'
import { publicUser } from '../utils/user.js'
import { AREAS, validatePayload, fallbackReport } from '../controllers/projectDeepDiveController.js'

const fullAnswers = () => Object.fromEntries(AREAS.map(area => [
  area.id,
  `${area.label}: I personally handled this part because it mattered for the project outcome.`,
]))

test('publicUser exposes normalized saved resume project items', () => {
  const user = publicUser({
    _id: 'user-1',
    name: 'Candidate',
    savedResume: {
      fileName: 'resume.pdf',
      projectItems: [
        { name: '  Chat App  ', description: ' Realtime chat ', tech: [' React ', '', 'Socket.io'] },
        {},
      ],
    },
  })

  assert.deepEqual(user.savedResume.projectItems, [
    { name: 'Chat App', description: 'Realtime chat', tech: ['React', 'Socket.io'] },
  ])
})

test('publicUser omits savedResume when none exists', () => {
  const user = publicUser({ _id: 'user-2', name: 'No Resume' })
  assert.equal(user.savedResume, null)
})

test('validatePayload requires a project name', () => {
  assert.throws(
    () => validatePayload({ project: { name: '' }, answers: fullAnswers() }),
    /project name/i,
  )
})

test('validatePayload requires all 6 areas with at least 10 characters', () => {
  const answers = fullAnswers()
  answers.scaling = 'short'
  delete answers.improvements

  assert.throws(
    () => validatePayload({ project: { name: 'Chat App' }, answers }),
    (error) => {
      assert.equal(error.status, 400)
      assert.match(error.message, /Scaling/)
      assert.match(error.message, /Improvements/)
      return true
    },
  )
})

test('validatePayload accepts complete answers and normalizes project fields', () => {
  const result = validatePayload({
    project: { name: '  Chat App ', description: ' Realtime chat ', tech: 'not-an-array' },
    answers: fullAnswers(),
  })

  assert.equal(result.project.name, 'Chat App')
  assert.equal(result.project.description, 'Realtime chat')
  assert.deepEqual(result.project.tech, [])
  assert.equal(Object.keys(result.answers).length, 6)
  for (const area of AREAS) {
    assert.ok(result.answers[area.id].length >= 10)
  }
})

test('fallbackReport returns 6 grounded area reports without invented facts', () => {
  const project = { name: 'Chat App', description: 'Realtime chat for study groups', tech: ['React'] }
  const answers = fullAnswers()
  answers.design = 'I used websockets because polling was too slow for my study group.'

  const report = fallbackReport(project, answers)

  assert.equal(report.areaReports.length, 6)
  assert.deepEqual(report.areaReports.map(item => item.area), AREAS.map(area => area.id))
  assert.ok(report.overallScore >= 0 && report.overallScore <= 100)
  assert.match(report.summary, /Chat App/)
  assert.ok(Array.isArray(report.weakPoints))
  assert.ok(Array.isArray(report.improvements))
  assert.ok(report.improvements.length > 0)
  for (const area of report.areaReports) {
    assert.ok(area.score >= 0 && area.score <= 100)
    assert.ok(['Clear', 'Partial', 'Weak'].includes(area.verdict))
    assert.ok(area.feedback)
    assert.ok(area.improve)
  }
})
