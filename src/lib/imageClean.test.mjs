import test from 'node:test'
import assert from 'node:assert/strict'
import { shouldClean, targetSize, stripImageMetadata } from './imageClean.js'

test('only jpeg, png and webp are re-drawn', () => {
  assert.equal(shouldClean({ type: 'image/jpeg' }), true)
  assert.equal(shouldClean({ type: 'image/png' }), true)
  assert.equal(shouldClean({ type: 'image/webp' }), true)
  assert.equal(shouldClean({ type: 'image/gif' }), false)
  assert.equal(shouldClean({ type: 'application/pdf' }), false)
  assert.equal(shouldClean(null), false)
})

test('large photos are scaled down, small ones are untouched', () => {
  assert.deepEqual(targetSize(8000, 4000), { width: 4096, height: 2048 })
  assert.deepEqual(targetSize(1000, 800), { width: 1000, height: 800 })
})

test('without a browser the original file is returned unchanged', async () => {
  const f = { type: 'image/jpeg', name: 'a.jpg' }
  assert.equal(await stripImageMetadata(f), f)
})
