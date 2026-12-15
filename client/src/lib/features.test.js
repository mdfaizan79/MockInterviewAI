import test from 'node:test'
import assert from 'node:assert/strict'
import {
  BOTTOM_TABS,
  FEATURES,
  NAV_ITEMS,
  featureCommands,
  featureTo,
  featuresForMenu,
  getFeature,
  hubFeatures,
  isFeatureAvailable,
} from './features.js'

const REQUIRED_FIELDS = ['id', 'name', 'color', 'category', 'status', 'description', 'bestFor', 'duration', 'aiCost', 'steps', 'reportIncludes', 'tips', 'prefill']

test('every feature has the metadata the UI needs', () => {
  for (const feature of FEATURES) {
    for (const field of REQUIRED_FIELDS) {
      assert.ok(feature[field] !== undefined && feature[field] !== null, `${feature.id} is missing ${field}`)
    }
    assert.ok(['technical', 'behavioral', 'coding', 'practice'].includes(feature.category), `${feature.id} has an unknown category`)
    assert.ok(['ready', 'new', 'beta', 'coming-soon'].includes(feature.status), `${feature.id} has an unknown status`)
    assert.ok(Array.isArray(feature.steps) && feature.steps.length >= 3, `${feature.id} needs 3+ steps`)
    assert.ok(Array.isArray(feature.menus) && feature.menus.length > 0, `${feature.id} must be reachable from a menu`)
  }
})

test('feature ids and routes are unique', () => {
  const ids = FEATURES.map(feature => feature.id)
  assert.equal(new Set(ids).size, ids.length)
  const routes = FEATURES.filter(feature => feature.route).map(feature => feature.route)
  assert.equal(new Set(routes).size, routes.length)
})

test('the dashboard hub has exactly the eight requested cards', () => {
  const ids = hubFeatures().map(feature => feature.id)
  assert.deepEqual(ids, [
    'technical-test',
    'practice-mistakes',
    'jd-interview',
    'project-deepdive',
    'hr-round',
    'ai-followup',
    'voice-interview',
    'live-coding',
  ])
})

test('unbuilt features are disabled and never link to a missing route', () => {
  const liveCoding = getFeature('live-coding')
  assert.equal(liveCoding.status, 'coming-soon')
  assert.equal(liveCoding.route, null)
  assert.equal(isFeatureAvailable(liveCoding), false)
  assert.ok(liveCoding.disabledReason)
  for (const feature of FEATURES) {
    if (feature.status !== 'coming-soon') assert.ok(feature.route, `${feature.id} needs a route`)
  }
})

test('header menus, dashboard, command palette and bottom bar share one config', () => {
  const interviews = featuresForMenu('interviews')
  assert.equal(interviews.length, 8)
  // The desktop Interviews mega-menu and the mobile bottom sheet both use this list.
  assert.deepEqual(interviews.map(feature => feature.id), hubFeatures().map(feature => feature.id))

  const practice = featuresForMenu('practice').map(feature => feature.id)
  assert.deepEqual(practice, ['practice-mistakes', 'resume-proof', 'recommended-practice'])

  const commands = featureCommands()
  assert.equal(commands.length, FEATURES.length)
  for (const feature of FEATURES) {
    const command = commands.find(item => item.id === `feature-${feature.id}`)
    assert.ok(command, `${feature.id} is missing from the command palette`)
    assert.equal(command.disabled, !isFeatureAvailable(feature))
    assert.equal(command.group, 'Features')
  }

  const interviewsTab = BOTTOM_TABS.find(tab => tab.id === 'interviews')
  assert.equal(interviewsTab.menu, 'interviews')
  assert.equal(featuresForMenu(interviewsTab.menu).length, 8)
  assert.ok(NAV_ITEMS.some(item => item.id === 'interviews' && item.menu === 'interviews'))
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
})
