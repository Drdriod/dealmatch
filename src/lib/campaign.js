// Campaign pages: small pure helpers shared by the browser, the server route and the tests.
// No DOM, no network. See supabase/migrations/20261126100000_campaign_pages.sql.

export const CAMPAIGN_TEMPLATES = [
  { value: 'property_sale', label: 'Property for sale' },
  { value: 'platform_signup', label: 'Platform sign-up' },
]

const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/
const SOURCE_RE = /^[a-z0-9_.-]{1,60}$/

export function isValidSlug(slug) {
  const s = String(slug || '')
  return s.length >= 3 && s.length <= 60 && SLUG_RE.test(s)
}

// Turn "Obot Idim Road Land!" into "obot-idim-road-land".
export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '')
}

// The ?src= tag on a campaign link. Anything odd becomes "other", nothing becomes "direct".
export function cleanSource(raw) {
  const s = String(raw ?? '').trim().toLowerCase()
  if (!s) return 'direct'
  return SOURCE_RE.test(s) ? s : 'other'
}

// Only the standard ad tags are kept, each trimmed, so a link cannot stuff arbitrary data into a lead.
export function pickUtm(search) {
  const out = {}
  const params = new URLSearchParams(search || '')
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']) {
    const v = params.get(key)
    if (v) out[key] = v.slice(0, 100)
  }
  return out
}

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]))
}

export function campaignPhotoUrl(supabaseUrl, path) {
  if (!path) return ''
  const base = String(supabaseUrl || '').replace(/\/+$/, '')
  return `${base}/storage/v1/object/public/campaign-images/${String(path).split('/').map(encodeURIComponent).join('/')}`
}

// A conservative check on an address typed into the admin form.
export function isValidEmail(email) {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(email || '')) && String(email).length <= 200
}

// Digits and a leading plus only, 7 to 15 digits, as the database expects.
export function cleanPhone(raw) {
  const s = String(raw ?? '').replace(/[^0-9+]/g, '')
  return /^\+?[0-9]{7,15}$/.test(s) ? s : ''
}

// Checks one enquiry the same way the database will, so the form can say what is wrong first.
export function validateLead({ name, phone, email, consent }) {
  if (!String(name || '').trim() || String(name).trim().length < 2) return 'Please enter your name'
  const p = cleanPhone(phone)
  const e = String(email || '').trim()
  if (!p && !e) return 'Please give a phone number or an email'
  if (String(phone || '').trim() && !p) return 'That phone number does not look right'
  if (e && !isValidEmail(e)) return 'That email does not look right'
  if (consent !== true) return 'Please tick the box so we may contact you'
  return null
}

// Temporary compatibility for deployments still returning the original Aka Road record.
// Apply only after the published-only lookup, in both browser and preview renderers.
// Do not replace later admin edits or embed the original street number in the bundle.
export function publicCampaign(page) {
  if (page?.slug !== 'commercial-property-for-sale' || page.template !== 'property_sale'
    || page.headline !== 'A Prime Roadside Property Acquisition Opportunity'
    || !page.facts?.some(f => f.label === 'Location' && /^\d+\s+Obot Idim, Aka Road/i.test(f.value))) return page

  return {
    ...page,
    title: 'Roadside property for sale on Aka–Obot Idim Road, Ibesikpo Asutan',
    headline: 'Roadside property on Aka–Obot Idim Road',
    subheadline: 'The plot has direct frontage on a tarred main road. An older building on the site is partly occupied.',
    description: "The family is offering the land and existing structures for outright purchase. The plot has an irregular boundary. The buyer and family will agree on handover terms and timing.\n\nIf you are considering a shop, office or logistics centre, check the frontage, vehicle access and parking against your requirements. Confirm the survey, title and permitted use before committing to a purchase.",
    disclosure: 'The property belongs to the family of Divine Bassey, founder of DealMatch Technology Limited. He represents the family in the sale. DealMatch Marketplace coordinates enquiries and private inspections.',
    facts: page.facts.map(f => {
      if (f.label === 'Location') return { ...f, value: 'Aka–Obot Idim Road, Ibesikpo Asutan, Akwa Ibom State' }
      if (f.label === 'Asking price' && f.value === '₦100,000,000') return { ...f, value: '₦90,000,000' }
      if (f.label === 'Occupancy' && f.value === 'Existing building is occupied') return { ...f, value: 'Building partly occupied' }
      if (f.label === 'Sale type' && f.value === 'Direct property sale') return { ...f, value: 'Outright sale' }
      return f
    }),
  }
}

// Plain HTML for link previews and crawlers (WhatsApp, Facebook, Google). People get the app page.
export function renderCampaignHtml(record, { origin, supabaseUrl }) {
  const c = publicCampaign(record)
  const url = `${origin}/l/${c.slug}`
  const photo = c.photos && c.photos[0] ? campaignPhotoUrl(supabaseUrl, c.photos[0]) : ''
  const desc = c.subheadline || (c.description || '').slice(0, 200) || c.headline
  const facts = (Array.isArray(c.facts) ? c.facts : [])
    .map((f) => `<li>${escapeHtml(f.label)}: ${escapeHtml(f.value)}</li>`).join('')
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>${escapeHtml(c.title)}</title>
<meta name="description" content="${escapeHtml(desc)}">
<link rel="canonical" href="${escapeHtml(url)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${c.template === 'property_sale' ? 'DealMatch Technology Limited' : 'DealMatch'}">
<meta property="og:title" content="${escapeHtml(c.title)}">
<meta property="og:description" content="${escapeHtml(desc)}">
<meta property="og:url" content="${escapeHtml(url)}">
${photo ? `<meta property="og:image" content="${escapeHtml(photo)}">\n<meta name="twitter:card" content="summary_large_image">` : '<meta name="twitter:card" content="summary">'}
</head><body><main><h1>${escapeHtml(c.headline)}</h1>
${c.subheadline ? `<p>${escapeHtml(c.subheadline)}</p>` : ''}
${facts ? `<ul>${facts}</ul>` : ''}
${c.disclosure ? `<p>${escapeHtml(c.disclosure)}</p>` : ''}
<p><a href="${escapeHtml(url)}">${escapeHtml(c.cta_label || 'Open')}</a></p></main></body></html>`
}
