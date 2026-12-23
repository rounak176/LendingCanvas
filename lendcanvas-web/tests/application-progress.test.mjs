import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { isComplete, requiredProgress, visibleFields, firstIncompleteSection } from '../src/features/applications/progress.ts'

const config = JSON.parse(
  readFileSync(
    new URL('../src/generated/contracts/lender.example.json', import.meta.url),
    'utf8',
  ),
)
const fields = config.application.sections.flatMap((section) => section.fields)

test('funding progress only counts valid amounts within the configured range', () => {
  const amount = fields.find((field) => field.id === 'requestedAmount')
  assert.equal(isComplete(amount, '0'), false)
  assert.equal(
    isComplete(amount, String(config.products[0].amount.maximum + 1)),
    false,
  )
  assert.equal(
    isComplete(amount, String(config.products[0].amount.minimum)),
    true,
  )
  assert.equal(isComplete(amount, '50000.5'), false)
})

test('hidden conditional questions do not inflate required progress', () => {
  const conditional = fields.find(
    (field) => field.visibleWhen && field.required,
  )
  const section = config.application.sections.find((item) =>
    item.fields.includes(conditional),
  )
  const answers = {
    [conditional.visibleWhen.fieldId]: conditional.visibleWhen.value,
  }
  assert.equal(visibleFields(section, {}).includes(conditional), false)
  assert.equal(visibleFields(section, answers).includes(conditional), true)
  assert.equal(
    requiredProgress([section], answers).total,
    requiredProgress([section], {}).total + 1,
  )
})

test('required consent must be checked and invalid contact details stay incomplete', () => {
  const consent = fields.find((field) => field.type === 'consent')
  assert.equal(isComplete(consent, false), false)
  assert.equal(isComplete(consent, true), true)
  assert.equal(
    isComplete(
      fields.find((field) => field.type === 'email'),
      'not-an-email',
    ),
    false,
  )
  assert.equal(
    isComplete(
      fields.find((field) => field.type === 'phone'),
      '123',
    ),
    false,
  )
})


test('application gates later steps until visible required answers and final consent are complete', () => {
  const answers = {
    fullName: 'Demo Applicant', email: 'demo@example.com', mobile: '9999999999', city: 'Pune',
    businessType: 'sole_proprietor', yearsOperating: '3', annualRevenue: '1000000',
    requestedAmount: '50000', purpose: 'working_capital',
  }
  const sections = config.application.sections
  const consent = fields.find((field) => field.type === 'consent')
  assert.equal(firstIncompleteSection(sections, {}), 0)
  assert.equal(firstIncompleteSection(sections, answers), sections.length - 1)
  answers[consent.id] = true
  assert.equal(firstIncompleteSection(sections, answers), -1)
  answers.businessType = 'private_limited'
  assert.equal(firstIncompleteSection(sections, answers), 1)
  answers.registrationNumber = 'DEMO-REGISTRATION'
  assert.equal(firstIncompleteSection(sections, answers), -1)
  answers.mobile = '123'
  assert.equal(firstIncompleteSection(sections, answers), 0)
})
