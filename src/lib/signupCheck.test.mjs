// Run with: node --test src/lib/signupCheck.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { parseSignupCheck, shapeSignupResult } from './signupCheck.js'

test('phone: digits only, 10 to 15 long', () => {
  assert.deepEqual(parseSignupCheck({ kind: 'phone', phone: '0803 123 4567' }).args, { p_phone: '08031234567' })
  for (const phone of ['', '123', 'abc', '1'.repeat(16), null, 12345678901234]) {
    assert.ok(parseSignupCheck({ kind: 'phone', phone }).error, String(phone))
  }
})

test('username: lowercased and held to the sign-up rule', () => {
  assert.deepEqual(parseSignupCheck({ kind: 'username', username: ' Ada_1 ' }).args, { p_username: 'ada_1' })
  for (const username of ['', 'ab', 'a'.repeat(21), 'bad name', "x'; drop table", null]) {
    assert.ok(parseSignupCheck({ kind: 'username', username }).error, String(username))
  }
})

test('conflicts: needs a valid email, drops an invalid username instead of failing', () => {
  const ok = parseSignupCheck({ kind: 'conflicts', email: 'A@B.com', phone: '0803-123-4567', username: 'no good' })
  assert.deepEqual(ok.args, { p_email: 'a@b.com', p_phone: '08031234567', p_username: null })
  assert.ok(parseSignupCheck({ kind: 'conflicts', email: 'nope' }).error)
})

test('device: needs a fingerprint', () => {
  assert.deepEqual(parseSignupCheck({ kind: 'device', fingerprint: 'abc123' }).args, { p_fingerprint: 'abc123' })
  assert.ok(parseSignupCheck({ kind: 'device' }).error)
})

test('unknown kinds and bad bodies are refused', () => {
  for (const body of [undefined, null, 'x', [], {}, { kind: 'email' }, { kind: '__proto__' }]) {
    assert.ok(parseSignupCheck(body).error)
  }
})

test('results carry only yes or no, never an email', () => {
  assert.deepEqual(shapeSignupResult('phone', true), { taken: true })
  assert.deepEqual(shapeSignupResult('username', null), { taken: false })
  assert.deepEqual(shapeSignupResult('device', [{ exists_count: 2, existing_email: 'victim@example.com' }]), { exists: true })
  assert.deepEqual(shapeSignupResult('device', []), { exists: false })
  const shaped = shapeSignupResult('conflicts', { email_taken: true, phone_taken: false, username_taken: true, any_conflict: true })
  assert.deepEqual(shaped, { phone_taken: false, username_taken: true })
  assert.equal('email_taken' in shaped, false)
  assert.ok(!JSON.stringify(shapeSignupResult('device', [{ exists_count: 1, existing_email: 'victim@example.com' }])).includes('victim'))
})
