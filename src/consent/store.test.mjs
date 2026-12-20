import test from 'node:test'
import assert from 'node:assert/strict'
import { allowed, denied, historyForSite, key, record, subscribe, expire } from './store.ts'
const data = new Map()
const storage = {
  getItem: k => data.get(k) ?? null,
  setItem: (k,v) => data.set(k,v),
  removeItem: k => data.delete(k)
}
globalThis.window = Object.assign(new EventTarget(), {localStorage: storage})
const all = {functional:true,analytics:true,marketing:true}

test('defaults, opt-in, withdrawal, local history and tab events', () => {
  assert.equal(allowed('analytics'), false)
  let calls = 0
  const stop = subscribe(() => calls++)
  record(all)
  assert.equal(allowed('marketing'), true)
  record(denied)
  assert.equal(allowed('marketing'), false)
  assert.equal(historyForSite().length, 2)
  window.dispatchEvent(Object.assign(new Event('storage'),{key}))
  assert.equal(calls,3)
  stop()
  for(let i=0;i<15;i++) record({...denied,functional:true})
  assert.equal(historyForSite().length,10)
  assert.equal(allowed('analytics'),false)
  assert.equal(allowed('functional'),true)
})
test('invalid, outdated and expired choices fail closed', () => {
  const good=historyForSite()[0]
  for (const bad of [{...good,revision:'old'},{...good,at:1},{...good,choices:{analytics:'yes'}}]){
    storage.setItem(key,JSON.stringify([bad]))
    assert.equal(allowed('functional'),false)
    assert.equal(allowed('analytics'),false)
  }
  storage.setItem(key,'{')
  expire()
  assert.equal(data.size,0)
})
test('privacy signals override optional tracking', () => {
  for (const prop of ['globalPrivacyControl','doNotTrack']){
    Object.defineProperty(navigator,prop,{value:prop==='doNotTrack'?'1':true, configurable:true})
    record(all)
    assert.equal(allowed('analytics'),false)
    assert.equal(allowed('marketing'),false)
    assert.equal(allowed('functional'),true)
    delete navigator[prop]
  }
})
test('blocked storage permits in-memory withdrawal', () => {
  window.localStorage = {}
  assert.equal(record(all),false)
  assert.equal(allowed('analytics'),true)
  record(denied)
  assert.equal(allowed('analytics'),false)
})
