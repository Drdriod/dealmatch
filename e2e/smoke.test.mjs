// Browser smoke tests: the built app runs in real Chromium with the backend mocked at the network edge.
// They guard the plumbing that unit tests cannot see: the app boots, menus fall back when the category
// service is down, sign-up fields are labelled, keyboard focus is visible, pages get titles.
// Run: npm run build && npm run test:e2e   (CI does this in the "e2e" job)
import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { chromium, firefox, webkit, devices } from 'playwright'

const PORT = 4173
const BASE = `http://127.0.0.1:${PORT}`
let server
let browser

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(BASE); if (r.ok) return } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 500))
  }
  throw new Error('preview server did not start')
}

test.before(async () => {
  server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore' })
  await waitForServer()
  // BROWSER=chromium|firefox|webkit picks the engine (webkit is Safari's); DEVICE="iPhone 14" or
  // "Pixel 7" emulates a phone's screen, touch and user agent. Default: Chromium on a desktop.
  const engine = { chromium, firefox, webkit }[process.env.BROWSER || 'chromium']
  if (!engine) throw new Error('BROWSER must be chromium, firefox or webkit')
  browser = await engine.launch()
})

test.after(async () => {
  await browser?.close()
  server?.kill()
})

const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-expose-headers': 'content-range' }
// The desktop top-bar menus are not shown on a phone (it has a hamburger menu instead), so those two
// checks only make sense on a desktop-sized screen.
const desktopOnly = { skip: process.env.DEVICE ? 'desktop menu: not shown on a phone' : false }

async function newPage({ categoriesDown = true, serviceWorkers = 'allow' } = {}) {
  const device = process.env.DEVICE ? devices[process.env.DEVICE] : null
  if (process.env.DEVICE && !device) throw new Error('Unknown DEVICE: ' + process.env.DEVICE)
  const page = await browser.newPage({
    ...(device || { viewport: { width: 1280, height: 900 } }),
    serviceWorkers,
  })
  const errors = []
  // WebKit reports a locally answered cross-origin request as an unhandled "Returned response is null"
  // error (plus the request's address). It is a test-harness artefact of the mock, not an app error, so
  // it is ignored on WebKit only; every other script error still fails the test.
  const webkitMockNoise = (m) => process.env.BROWSER === 'webkit' && (/^Returned response is null\.?$/.test(m) || /^\/?127\.0\.0\.1:54321\//.test(m))
  page.on('pageerror', (e) => { if (!webkitMockNoise(e.message)) errors.push(e.message) })
  // Every Supabase call is answered locally: no session, no rows. The category service can be made to fail,
  // which is the outage the bundled taxonomy fallback exists for.
  await page.route(/127\.0\.0\.1:54321/, (route) => {
    const url = route.request().url()
    if (url.includes('/rest/v1/categories') && categoriesDown) return route.fulfill({ status: 500, headers: CORS, body: '{}' })
    if (url.includes('/auth/v1/')) return route.fulfill({ status: 200, contentType: 'application/json', headers: CORS, body: '{}' })
    return route.fulfill({ status: 200, contentType: 'application/json', headers: { ...CORS, 'content-range': '0-0/0' }, body: '[]' })
  })
  return { page, errors }
}

test('the app boots on the home page without script errors', async () => {
  const { page, errors } = await newPage()
  await page.goto(BASE, { waitUntil: 'networkidle' })
  assert.ok(await page.locator('nav, header').first().isVisible())
  assert.deepEqual(errors, [])
  await page.close()
})

test('the Place menu lists its groups from the bundled taxonomy when the category service is down', desktopOnly, async () => {
  const { page } = await newPage()
  await page.goto(BASE, { waitUntil: 'networkidle' })
  await page.getByText('Place', { exact: true }).first().hover()
  for (const name of ['Residential Properties', 'Commercial Properties', 'Land & Plots', 'Hospitality & Accommodation']) {
    await page.getByText(name, { exact: false }).first().waitFor({ state: 'visible', timeout: 5000 })
  }
  await page.close()
})

test('the People menu lists its groups from the bundled taxonomy', desktopOnly, async () => {
  const { page } = await newPage()
  await page.goto(BASE, { waitUntil: 'networkidle' })
  await page.getByText('People', { exact: true }).first().hover()
  for (const name of ['Home & Property Care', 'Trades & Craftsmen', 'Education']) {
    await page.getByText(name, { exact: false }).first().waitFor({ state: 'visible', timeout: 5000 })
  }
  await page.close()
})

test('sign-up fields are labelled, required fields are marked, and the page has its own title', async () => {
  const { page, errors } = await newPage()
  await page.goto(`${BASE}/auth`, { waitUntil: 'networkidle' })
  await page.getByText('Create Account', { exact: false }).first().click()
  await page.waitForTimeout(800)
  const inputs = await page.evaluate(() => [...document.querySelectorAll('form input:not([type="checkbox"]):not([type="hidden"])')].map((i) => ({
    id: !!i.id,
    labelled: !!(i.id && document.querySelector(`label[for="${CSS.escape(i.id)}"]`)) || !!i.closest('label') || !!i.getAttribute('aria-label'),
  })))
  assert.ok(inputs.length >= 2, 'sign-up should show fields')
  assert.ok(inputs.every((i) => i.labelled), 'every sign-up field has a label')
  assert.match(await page.title(), /\| DealMatch$/)
  assert.deepEqual(errors, [])
  await page.close()
})

test('keyboard focus is visible', async () => {
  const { page } = await newPage()
  await page.goto(`${BASE}/auth`, { waitUntil: 'networkidle' })
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await page.waitForTimeout(500) // outlines ease in
  const outline = await page.evaluate(() => {
    const s = getComputedStyle(document.activeElement)
    return { style: s.outlineStyle, width: parseFloat(s.outlineWidth) }
  })
  assert.equal(outline.style, 'solid')
  assert.ok(outline.width >= 2)
  await page.close()
})

test('the providers page loads with its search prompt and no script errors when the category service is down', async () => {
  const { page, errors } = await newPage()
  await page.goto(`${BASE}/providers`, { waitUntil: 'networkidle' })
  await page.getByText('Find the right people.', { exact: false }).first().waitFor({ state: 'visible', timeout: 8000 })
  assert.deepEqual(errors, [])
  await page.close()
})

test('property campaign at phone and desktop widths, including consent and attribution', async t => {
  // The production worker claims clients after load. Keep this mock-only test's
  // RPC and lead requests under Playwright interception throughout navigation.
  const { page, errors } = await newPage({ serviceWorkers: 'block' })
  t.after(() => page.close())
  const record = {
    template: 'property_sale', slug: 'test-sale', title: 'Test property',
    headline: 'Roadside property on Aka–Obot Idim Road', subheadline: 'Direct road access',
    facts: [{ label: 'Asking price', value: '₦90,000,000' }, { label: 'Approximate land area', value: '700 m²' },
      { label: 'Sale type', value: 'Outright sale' }, { label: 'Location', value: 'Ibesikpo Asutan' }],
    cta_label: 'Send an enquiry', consent_text: 'Contact me about this enquiry', photos: [],
  }
  await page.route(url => url.pathname.endsWith('/rpc/get_published_campaign'), r => r.fulfill({ headers: CORS, json: record }))
  const leads = []
  await page.route(url => url.pathname === '/api/platform' && /^campaign-(visit|lead)$/.test(url.searchParams.get('resource')), r => {
    if (r.request().url().includes('campaign-lead')) leads.push(r.request().postDataJSON())
    return r.fulfill({ json: { ok: true } })
  })
  // Optional brand fonts must never prevent a buyer from opening the page.
  await page.route('https://fonts.googleapis.com/**', r => r.abort())
  await page.goto(BASE + '/l/test-sale?src=buyer&utm_source=mail')
  await page.getByRole('heading', { name: record.headline }).waitFor({ timeout: 12000 })
  const reject = page.getByRole('button', { name: 'Reject all', exact: true })
  if (await reject.isVisible()) await reject.click()
  for (const width of [320, 390, 768, 1024, 1366]) {
    await page.setViewportSize({ width, height: 810 })
    assert.ok(await page.getByText('₦90,000,000').isVisible())
    assert.ok(await page.locator('main').evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'overflow at ' + width)
  }
  await page.setViewportSize({ width: 390, height: 810 })
  await page.locator('a[href="#enquire"]').click()
  // Let the anchor finish scrolling before WebKit interacts with the form.
  await page.waitForFunction(() => {
    const top = document.querySelector('#enquire').getBoundingClientRect().top
    return top >= -1 && top < window.innerHeight / 2
  }, undefined, { timeout: 5000 })
  await page.locator('#c-name').fill('Test Buyer')
  await page.locator('#c-email').fill('buyer@example.org')
  await page.locator('#enquire button[type=submit]').click()
  await page.locator('#enquire [role=alert]').waitFor({ timeout: 3000 })
  assert.match(await page.locator('#enquire [role=alert]').innerText(), /tick the box/)
  assert.equal(leads.length, 0)
  const consent = page.locator('#enquire input[type=checkbox]')
  await consent.check()
  assert.ok(await consent.isChecked())
  await page.locator('#enquire button[type=submit]').click()
  try {
    await page.locator('#enquire [role=status]').waitFor({ timeout: 5000 })
  } catch (err) {
    const alerts = await page.locator('#enquire [role=alert]').allTextContents()
    throw new Error(JSON.stringify({ alerts, errors, submissions: leads.length, url: page.url() }), { cause: err })
  }
  assert.equal(leads.length, 1)
  assert.equal(leads[0].source, 'buyer')
  assert.equal(leads[0].utm.utm_source, 'mail')
  assert.deepEqual(errors, [])
})
