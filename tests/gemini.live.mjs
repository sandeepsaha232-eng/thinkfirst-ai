import assert from 'node:assert/strict'
import test from 'node:test'
import { gemini } from '../src/lib/tutor/provider.ts'

const base = { turn: 1, hintsUsed: 0, clarificationUsed: false, attempts: [], hints: [], allowedResponses: ['summary', 'hint', 'clarification', 'redirect'] }
const tutor = gemini()

test('real Gemini grades complete and partial traces using the official Concept Card', async () => {
  assert.ok(process.env.GEMINI_API_KEY?.trim(), 'GEMINI_API_KEY must be configured in the secure environment')
  const full = await tutor('Start with lo 0 and hi 8. Position 4 holds 23, discard it and everything before it, lo becomes 5. Position 6 holds 38, discard it and everything after it, hi becomes 5. Position 5 holds 31. Found at index 5 after three comparisons.', base)
  assert.equal(full.correctness, 'correct')
  assert.equal(full.demonstratedCheckpoints.length, 5)
  assert.equal(full.missingCheckpoints.length, 0)
  const partial = await tutor('The first midpoint is 4 and its value is 23. I then look to the right.', base)
  assert.notEqual(partial.correctness, 'correct')
  assert.ok(partial.missingCheckpoints.includes('updates'))
})
