import test from 'node:test'
import assert from 'node:assert/strict'
import {
  BOTTOM_TABS,
  DEFAULT_RETURN_TO,
  FEATURES,
  FINDER_GOALS,
  FINDER_TIMES,
  GUIDE_CATEGORIES,
  GUIDE_FAQS,
  NAV_ITEMS,
  compareFeatureRows,
  featureAnchor,
  featureCommands,
  featureReturnTo,
  featureTo,
  featuresForMenu,
  getFeature,
  hubFeatures,
  isFeatureAvailable,
  recommendFeature,
  sanitizeReturnTo,
  statusLabel,
} from './features.js'
import { GUIDE_SEO, LANDING_SEO, faqPageJsonLd } from './seo.js'

const REQUIRED_FIELDS = [
  'id', 'name', 'color', 'category', 'status', 'description', 'bestFor',
  'duration', 'aiCost', 'steps', 'reportIncludes', 'tips', 'prefill', 'guide',
]
const GUIDE_FIELDS = [
  'summary', 'whoFor', 'steps', 'reportIncludes', 'rules', 'tips', 'notes',
  'requirements', 'faqs', 'preview',
]
const HUB_IDS = [
  'technical-test',
  'practice-mistakes',
  'jd-interview',
  'project-deepdive',
  'hr-round',
  'ai-followup',
  'voice-interview',
  'live-coding',
]
const PREVIEW_KINDS = ['choice', 'timeline', 'tags', 'tabs', 'chat', 'toggle', 'code']

const assertNonEmptyString = (value, label) => {
  assert.equal(typeof value, 'string', `${label} must be a string`)
  assert.ok(value.trim().length > 0, `${label} must not be empty`)
}

test('every feature has the metadata the UI needs, including a complete guide', () => {
  for (const feature of FEATURES) {
    for (const field of REQUIRED_FIELDS) {
      assert.ok(feature[field] !== undefined && feature[field] !== null, `${feature.id} is missing ${field}`)
    }
    assert.ok(['technical', 'behavioral', 'coding', 'practice'].includes(feature.category), `${feature.id} has an unknown category`)
    assert.ok(['ready', 'new', 'beta', 'coming-soon'].includes(feature.status), `${feature.id} has an unknown status`)
    assert.ok(Array.isArray(feature.steps) && feature.steps.length >= 3, `${feature.id} needs 3+ steps`)
    assert.ok(Array.isArray(feature.menus) && feature.menus.length > 0, `${feature.id} must be reachable from a menu`)
    assert.equal(typeof feature.aiCost, 'number', `${feature.id} aiCost must be numeric`)

    const guide = feature.guide
    for (const field of GUIDE_FIELDS) {
      assert.ok(guide[field] !== undefined, `${feature.id} guide is missing ${field}`)
    }
    assertNonEmptyString(guide.summary, `${feature.id} guide.summary`)
    assertNonEmptyString(guide.whoFor, `${feature.id} guide.whoFor`)
    assert.ok(Array.isArray(guide.steps) && guide.steps.length >= 4 && guide.steps.length <= 5, `${feature.id} guide needs 4-5 steps`)
    guide.steps.forEach(step => assertNonEmptyString(step, `${feature.id} guide step`))
    for (const key of ['reportIncludes', 'rules', 'tips', 'notes']) {
      assert.ok(Array.isArray(guide[key]) && guide[key].length > 0, `${feature.id} guide.${key} must have entries`)
      guide[key].forEach(item => assertNonEmptyString(item, `${feature.id} guide.${key}`))
    }
    for (const key of ['resume', 'microphone', 'sandbox']) {
      assert.equal(typeof guide.requirements[key], 'boolean', `${feature.id} guide.requirements.${key} must be boolean`)
    }
    assert.ok(Array.isArray(guide.faqs) && guide.faqs.length > 0, `${feature.id} guide needs at least one FAQ`)
    guide.faqs.forEach(item => {
      assertNonEmptyString(item.q, `${feature.id} guide FAQ question`)
      assertNonEmptyString(item.a, `${feature.id} guide FAQ answer`)
    })
    if (feature.inHub) {
      assert.ok(guide.preview, `${feature.id} is in the hub and needs a static mini preview`)
      assert.ok(PREVIEW_KINDS.includes(guide.preview.kind), `${feature.id} preview kind is unknown`)
      assertNonEmptyString(guide.preview.label, `${feature.id} preview label`)
      if (guide.preview.kind === 'choice') {
        assert.ok(Array.isArray(guide.preview.options) && guide.preview.options.length >= 2)
        assert.ok(Number.isInteger(guide.preview.answer) && guide.preview.answer >= 0 && guide.preview.answer < guide.preview.options.length)
      }
      if (guide.preview.kind === 'chat') {
        assert.ok(Array.isArray(guide.preview.messages) && guide.preview.messages.length >= 2)
      }
      if (guide.preview.kind === 'code') {
        assertNonEmptyString(guide.preview.code, `${feature.id} preview code`)
        assert.ok(Array.isArray(guide.preview.tests) && guide.preview.tests.length > 0)
      }
      if (guide.preview.kind === 'toggle') {
        assert.ok(Array.isArray(guide.preview.tabs) && guide.preview.tabs.length >= 2)
        guide.preview.tabs.forEach(tab => assertNonEmptyString(guide.preview.content[tab], `${feature.id} preview ${tab}`))
      }
      if (['timeline', 'tags', 'tabs'].includes(guide.preview.kind)) {
        assert.ok(Array.isArray(guide.preview.items) && guide.preview.items.length >= 2)
      }
    }
  }
})

test('feature ids and routes are unique and guide copy has no placeholders', () => {
  const ids = FEATURES.map(feature => feature.id)
  assert.equal(new Set(ids).size, ids.length)
  const routes = FEATURES.filter(feature => feature.route).map(feature => feature.route)
  assert.equal(new Set(routes).size, routes.length)
  for (const feature of FEATURES) {
    assert.doesNotMatch(JSON.stringify(feature.guide), /\bTODO\b|\bTBD\b|lorem ipsum/i, `${feature.id} guide has placeholder copy`)
  }
})

test('the dashboard hub has exactly the eight requested cards', () => {
  assert.deepEqual(hubFeatures().map(feature => feature.id), HUB_IDS)
  assert.equal(hubFeatures().length, 8)
  assert.equal(FEATURES.length, 10)
})

test('unbuilt features are disabled, keep a readable guide, and never link to a missing route', () => {
  const liveCoding = getFeature('live-coding')
  assert.equal(liveCoding.status, 'coming-soon')
  assert.equal(liveCoding.route, null)
  assert.equal(isFeatureAvailable(liveCoding), false)
  assert.equal(statusLabel(liveCoding), 'Coming soon')
  assert.equal(featureTo(liveCoding), null)
  assert.equal(featureReturnTo(liveCoding), DEFAULT_RETURN_TO)
  assert.ok(liveCoding.disabledReason)
  assert.ok(liveCoding.guide.summary.length > 40, 'coming-soon guide copy must stay readable')
  assert.ok(liveCoding.guide.steps.length >= 4)
  assert.equal(liveCoding.guide.requirements.sandbox, true)
  for (const feature of FEATURES) {
    if (feature.status !== 'coming-soon') assert.ok(feature.route, `${feature.id} needs a route`)
  }
  assert.equal(isFeatureAvailable(getFeature('voice-interview')), true)
  assert.equal(getFeature('voice-interview').guide.requirements.microphone, true)
  assert.equal(statusLabel(getFeature('hr-round')), 'Beta')
  assert.equal(statusLabel(getFeature('technical-test')), 'New')
})

test('header menus, dashboard, compare, command palette and bottom bar share one config', () => {
  const interviews = featuresForMenu('interviews')
  assert.equal(interviews.length, 8)
  assert.deepEqual(interviews.map(feature => feature.id), HUB_IDS)

  const practice = featuresForMenu('practice').map(feature => feature.id)
  assert.deepEqual(practice, ['practice-mistakes', 'resume-proof', 'recommended-practice'])

  const commands = featureCommands()
  assert.equal(commands.length, FEATURES.length)
  for (const feature of FEATURES) {
    const command = commands.find(item => item.id === `feature-${feature.id}`)
    assert.ok(command, `${feature.id} is missing from the logged-in command palette`)
    assert.equal(command.disabled, !isFeatureAvailable(feature))
    assert.equal(command.group, 'Features')
  }

  const guestCommands = featureCommands({ scope: 'guest' })
  assert.equal(guestCommands.length, 8)
  assert.deepEqual(guestCommands.map(command => command.feature.id), HUB_IDS)
  for (const command of guestCommands) {
    assert.equal(command.group, 'Feature guide')
    assert.equal(command.id, `feature-${command.feature.id}`)
    assert.equal(command.disabled, command.feature.id === 'live-coding')
    assert.ok(!command.path || command.feature.route === command.path)
  }

  const rows = compareFeatureRows()
  assert.equal(rows.length, 8)
  assert.deepEqual(rows.map(row => row.id), HUB_IDS)
  for (const row of rows) {
    const feature = getFeature(row.id)
    assert.equal(row.name, feature.name)
    assert.equal(row.status, feature.status)
    assert.equal(row.available, isFeatureAvailable(feature))
    assert.equal(row.format, feature.format)
    assert.equal(row.duration, feature.duration)
    assert.equal(row.usesAI, true)
    assert.equal(row.needsResume, feature.guide.requirements.resume)
    assert.equal(row.needsMicrophone, feature.guide.requirements.microphone)
    assert.equal(row.scoreReport, true)
    assertNonEmptyString(row.bestFor, `${row.id} compare bestFor`)
  }
  const voice = rows.find(row => row.id === 'voice-interview')
  assert.equal(voice.needsMicrophone, true)
  assert.equal(rows.find(row => row.id === 'live-coding').available, false)

  const interviewsTab = BOTTOM_TABS.find(tab => tab.id === 'interviews')
  assert.equal(interviewsTab.menu, 'interviews')
  assert.equal(featuresForMenu(interviewsTab.menu).length, 8)
  assert.ok(NAV_ITEMS.some(item => item.id === 'interviews' && item.menu === 'interviews'))
})

test('guide filters, finder options and shared FAQs are complete', () => {
  assert.deepEqual(GUIDE_CATEGORIES.map(item => item.id), ['all', 'technical', 'behavioral', 'coding', 'practice'])
  assert.equal(new Set(GUIDE_CATEGORIES.map(item => item.id)).size, GUIDE_CATEGORIES.length)
  const categoryIds = new Set(GUIDE_CATEGORIES.map(item => item.id))
  for (const feature of hubFeatures()) {
    assert.ok(categoryIds.has(feature.category), `${feature.id} category is missing from the filter chips`)
  }

  assert.deepEqual(FINDER_GOALS.map(item => item.id), ['technical', 'behavioral', 'coding', 'job-specific'])
  assert.deepEqual(FINDER_TIMES.map(item => item.id), ['10', '20', '45+'])
  for (const item of [...FINDER_GOALS, ...FINDER_TIMES]) {
    assertNonEmptyString(item.label, 'finder label')
    assertNonEmptyString(item.description, 'finder description')
  }

  assert.ok(GUIDE_FAQS.length >= 6)
  assert.equal(new Set(GUIDE_FAQS.map(item => item.q)).size, GUIDE_FAQS.length)
  for (const item of GUIDE_FAQS) {
    assertNonEmptyString(item.q, 'FAQ question')
    assertNonEmptyString(item.a, 'FAQ answer')
  }
  const jsonLd = faqPageJsonLd()
  assert.equal(jsonLd['@context'], 'https://schema.org')
  assert.equal(jsonLd['@type'], 'FAQPage')
  assert.equal(jsonLd.mainEntity.length, GUIDE_FAQS.length)
  assert.equal(jsonLd.mainEntity[0].acceptedAnswer.text, GUIDE_FAQS[0].a)
  assert.ok(GUIDE_SEO.title.length > 10 && GUIDE_SEO.path === '/dashboard')
  assert.ok(LANDING_SEO.title.length > 10 && LANDING_SEO.path === '/')
  assert.notEqual(GUIDE_SEO.title, LANDING_SEO.title)
})

test('the finder recommendation matrix is config-only and fully mapped', () => {
  const expected = {
    technical: { 10: 'technical-test', 20: 'ai-followup', '45+': 'project-deepdive' },
    behavioral: { 10: 'hr-round', 20: 'voice-interview', '45+': 'hr-round' },
    coding: { 10: 'live-coding', 20: 'live-coding', '45+': 'live-coding' },
    'job-specific': { 10: 'jd-interview', 20: 'jd-interview', '45+': 'jd-interview' },
  }
  for (const [goal, times] of Object.entries(expected)) {
    for (const [time, id] of Object.entries(times)) {
      const result = recommendFeature({ goal, time })
      assert.equal(result?.id, id, `${goal}/${time}`)
      assert.ok(hubFeatures().some(feature => feature.id === result.id))
    }
  }
  assert.equal(recommendFeature({ goal: 'unknown', time: '10' })?.id, 'ai-followup')
  assert.equal(recommendFeature({})?.id, 'ai-followup')
  assert.equal(recommendFeature({}, []), null)
})

test('bottom tabs and desktop nav describe the same destinations', () => {
  const navIds = NAV_ITEMS.map(item => item.id)
  const tabIds = BOTTOM_TABS.map(item => item.id)
  assert.deepEqual(tabIds, navIds)
  for (const tab of BOTTOM_TABS.filter(item => item.to)) {
    const nav = NAV_ITEMS.find(item => item.id === tab.id)
    assert.equal(nav.to, tab.to, `${tab.id} points somewhere different in the header`)
  }
})

test('featureTo adds prefill settings without breaking the route', () => {
  assert.equal(featureTo(getFeature('practice-mistakes')), '/practice')
  assert.equal(featureTo(getFeature('technical-test'), { tech: 'SQL', level: 'mid' }), '/upload?tech=SQL&level=mid')
  assert.equal(featureTo(getFeature('recommended-practice')), '/dashboard#recommended')
  assert.equal(featureTo(getFeature('live-coding')), null)
  assert.equal(featureAnchor(getFeature('hr-round')), 'feature-hr-round')
  assert.equal(featureReturnTo(getFeature('hr-round')), '/hr-round')
  assert.equal(featureReturnTo(getFeature('technical-test')), '/upload?level=junior&questionCount=10')
  assert.equal(featureReturnTo(null), DEFAULT_RETURN_TO)
})

test('sanitizeReturnTo preserves safe same-origin destinations', () => {
  const safe = [
    '/dashboard',
    '/hr-round',
    '/dashboard#feature-hr-round',
    '/dashboard#how-it-works',
    '/upload?tech=SQL&level=mid',
    '/dashboard?tab=guide#faq',
    '  /practice  ',
  ]
  for (const value of safe) {
    const result = sanitizeReturnTo(value)
    assert.ok(result.startsWith('/') && !result.startsWith('//'), `${value} -> ${result}`)
  }
  assert.equal(sanitizeReturnTo('/dashboard'), '/dashboard')
  assert.equal(sanitizeReturnTo('/hr-round'), '/hr-round')
  assert.equal(sanitizeReturnTo('/dashboard#feature-hr-round'), '/dashboard#feature-hr-round')
  assert.equal(sanitizeReturnTo('/upload?tech=SQL&level=mid'), '/upload?tech=SQL&level=mid')
  assert.equal(sanitizeReturnTo('  /practice  '), '/practice')
  assert.equal(sanitizeReturnTo('/practice', '/dashboard'), '/practice')
})

test('sanitizeReturnTo rejects external, protocol-relative and executable URLs', () => {
  const malicious = [
    'https://evil.com',
    'http://evil.com/dashboard',
    'https://evil.com/dashboard',
    '//evil.com',
    '///evil.com',
    '//evil.com/dashboard',
    '/\\evil.com',
    '\\\\evil.com',
    '/%5cevil.com',
    '/%2f%2fevil.com',
    '/%2F%2Fevil.com',
    'javascript:alert(1)',
    'JavaScript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
    'file:///etc/passwd',
    'evil.com',
    'dashboard',
    '',
    '   ',
    '/dashboard\nLocation: https://evil.com',
    '/dashboard\r\n',
    null,
    undefined,
    42,
    {},
    `/${'a'.repeat(2001)}`,
    '/%E0%A4%A',
  ]
  for (const value of malicious) {
    assert.equal(sanitizeReturnTo(value), '/dashboard', `expected fallback for ${JSON.stringify(value)}`)
    assert.equal(sanitizeReturnTo(value, '/custom-fallback'), '/custom-fallback', `custom fallback for ${JSON.stringify(value)}`)
  }
})

test('sanitized return destinations never change origin', () => {
  for (const feature of FEATURES) {
    const target = featureReturnTo(feature)
    assert.ok(target.startsWith('/') && !target.startsWith('//'), `${feature.id} -> ${target}`)
  }
})

test('guide copy matches actual product limits and disclaimers', () => {
  const hr = getFeature('hr-round')
  const hrText = JSON.stringify(hr.guide)
  assert.match(hrText, /not saved to (?:your account or )?History/i)
  assert.match(hrText, /STAR notes on conflict and failure answers/i)
  assert.doesNotMatch(hrText, /stored in your account/i)
  assert.doesNotMatch(hrText, /STAR breakdown/i)

  const project = getFeature('project-deepdive')
  const projectText = JSON.stringify(project.guide)
  assert.equal(project.guide.requirements.resume, false)
  assert.match(projectText, /add (?:a project |one )?manually/i)
  assert.doesNotMatch(projectText, /sample structure|sample answer structure/i)
  assert.match(projectText, /AI can be imperfect/i)

  const technical = getFeature('technical-test')
  const technicalText = JSON.stringify(technical.guide)
  assert.match(technicalText, /not an official ATS score or hiring guarantee/i)
  assert.match(technicalText, /optional/i)

  const voice = getFeature('voice-interview')
  const voiceText = JSON.stringify(voice.guide)
  assert.match(voiceText, /Google Gemini/i)
  assert.match(voiceText, /Accuracy, depth and clarity/i)
  assert.doesNotMatch(voiceText, /Content score/i)
  assert.match(voice.guide.notes.join(' '), /not store the audio/i)

  const ats = getFeature('resume-proof')
  const atsText = JSON.stringify(ats.guide)
  assert.match(atsText, /Rule-based|rule-based/i)
  assert.doesNotMatch(atsText, /real ATS filters|Flagged evidence|claims still need proof/i)

  const followUp = getFeature('ai-followup')
  assert.doesNotMatch(JSON.stringify(followUp), /one hint per question|One hint is available per question/i)
  assert.match(JSON.stringify(followUp.guide), /hint is available for each question/i)

  const recommended = getFeature('recommended-practice')
  assert.equal(recommended.aiCost, 0)
  assert.equal(compareFeatureRows([recommended])[0].usesAI, false)
  assert.match(recommended.guide.notes.join(' '), /no AI actions/i)
})

test('public FAQs and SEO describe quota, audio and live coding status accurately', () => {
  const faqText = GUIDE_FAQS.map(item => `${item.q} ${item.a}`).join(' ')
  assert.match(faqText, /AI Follow-up Interview and Voice transcription requests/)
  assert.match(faqText, /Google Gemini/)
  assert.match(faqText, /deleting your account removes your saved data/i)
  assert.match(GUIDE_SEO.description, /live coding \(coming soon\)/i)
  assert.ok(GUIDE_SEO.description.length <= 170, `SEO description is ${GUIDE_SEO.description.length} chars`)
  assert.match(getFeature('jd-interview').guide.reportIncludes.join(' '), /role-focused test/i)
  assert.match(FINDER_GOALS.find(goal => goal.id === 'coding').description, /coming soon/i)
})
