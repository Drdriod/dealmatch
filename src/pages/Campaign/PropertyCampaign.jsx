import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowDown, ArrowUpRight, Check, ChevronLeft, ChevronRight, Copy, FileText,
  Info, MapPin, Maximize2, Ruler, X,
} from 'lucide-react'
// Bundle the property styles with the route so a failed CSS preload cannot block the listing.
import propertyStyles from './PropertyCampaign.css?inline'

function CopyLink() {
  const [result, setResult] = useState('')
  const url = window.location.origin + window.location.pathname
  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setResult('copied')
    } catch {
      setResult('manual')
    }
  }
  return (
    <div className="dmSale_share">
      <button type="button" onClick={copy}>
        {result === 'copied' ? <Check size={16} /> : <Copy size={16} />}
        <span aria-live="polite">{result === 'copied' ? 'Copied' : 'Copy link'}</span>
      </button>
      {result === 'manual' && (
        <div>
          <input readOnly aria-label="Select and copy listing link" value={url} onFocus={e => e.target.select()} />
          <button type="button" onClick={() => setResult('')} aria-label="Close link"><X size={16} /></button>
        </div>
      )}
    </div>
  )
}

function Photos({ photos, name }) {
  const [active, setActive] = useState(0)
  const [failed, setFailed] = useState(false)
  function move(by) {
    setFailed(false)
    setActive(i => (i + by + photos.length) % photos.length)
  }
  return (
    <section className="dmSale_photos" aria-label="Property photographs">
      {failed ? <p>Photo unavailable</p> : (
        <a href={photos[active]} target="_blank" rel="noopener noreferrer" aria-label="Open full photograph in a new tab">
          <img src={photos[active]} alt={name + ' — photo ' + (active + 1)} onError={() => setFailed(true)} />
          <span><Maximize2 size={18} /></span>
        </a>
      )}
      {photos.length > 1 && (
        <div>
          <button type="button" aria-label="Previous photo" onClick={() => move(-1)}><ChevronLeft /></button>
          <span aria-live="polite">Photo {active + 1} of {photos.length}</span>
          <button type="button" aria-label="Next photo" onClick={() => move(1)}><ChevronRight /></button>
        </div>
      )}
    </section>
  )
}

// Decorative contours only. No implied parcel outline, boundary points or map.
function Contours() {
  return (
    <svg className="dmSale_contours" aria-hidden="true" viewBox="0 0 500 320" preserveAspectRatio="xMaxYMin slice" fill="none">
      {Array.from({ length: 26 }, (_, i) => (
        <path key={i} d="M160 -80 C300 -10 415 -80 370 65 S620 134 560 340"
          stroke="currentColor" transform={`translate(${i * 8 - 42} ${-i * 4 + 38})`} />
      ))}
    </svg>
  )
}

export default function PropertyCampaign({ page, photos, paragraphs, enquiry }) {
  const facts = page.facts || []
  const find = pattern => facts.find(f => pattern.test(f.label.trim()) && f.value)
  const price = find(/^(asking price|price)$/i)
  const area = find(/^(approximate )?(land |plot |site )?(area|size)$/i)
  const sale = find(/^sale type$/i)
  const location = find(/^location$/i)
  const details = facts.filter(f => ![price, area, sale, location].includes(f))
  const hasSummary = price || area || sale

  return (
    <div className="dmSale_page">
      <style>{propertyStyles}</style>
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&amp;family=Montserrat:wght@600;700&amp;display=swap" />
      <header>
        <div className="dmSale_wrap">
          <a href="https://dealmatchtech.com" className="dmSale_brand">
            <img width="2096" height="378" src="/brand/technology-wordmark.svg" alt="DealMatch Technology Limited" />
          </a>
          <nav aria-label="Property navigation">
            <Link to="/">Marketplace <ArrowUpRight size={16} /></Link>
            <CopyLink />
          </nav>
        </div>
      </header>
      <main>
        <section className="dmSale_hero" aria-labelledby="listing-heading">
          <div className="dmSale_wrap">
            <div className="dmSale_title">
              <p className="dmSale_kicker">Property for sale</p>
              <h1 id="listing-heading">{page.headline}</h1>
              {location && <p className="dmSale_location"><MapPin size={19} aria-hidden="true" />{location.value}</p>}
            </div>
            {hasSummary && (
              <dl className="dmSale_summary" aria-label="Sale overview" data-dark="">
                <Contours />
                {price && <div className="dmSale_price"><dt>{price.label}</dt><dd>{price.value}</dd></div>}
                {area && <div><dt><Ruler size={16} />{area.label}</dt><dd>{area.value}</dd></div>}
                {sale && <div><dt>{sale.label}</dt><dd>{sale.value}</dd></div>}
              </dl>
            )}
            <div className="dmSale_actions">
              <a href="#enquire">{page.cta_label}<ArrowDown size={18} /></a>
              <a href="#property-details">View details</a>
            </div>
          </div>
        </section>
        <div className="dmSale_wrap dmSale_layout">
          <article id="property-details" tabIndex={-1}>
            {photos.length > 0 && <Photos photos={photos} name={page.headline} />}
            <h2>Property overview</h2>
            {page.subheadline && <p className="dmSale_lead">{page.subheadline}</p>}
            {details.length > 0 && (
              <dl className="dmSale_facts">
                {details.map((fact, i) => <div key={i}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>)}
              </dl>
            )}
            {paragraphs.map((text, i) => <p key={i}>{text}</p>)}
            {page.documents?.length > 0 && (
              <section className="dmSale_note">
                <h3><FileText size={19} />Documents for review</h3>
                <ul>{page.documents.map((doc, i) => <li key={i}>{doc}</li>)}</ul>
              </section>
            )}
            {page.disclosure && (
              <section className="dmSale_note">
                <h3><Info size={19} />Seller disclosure</h3>
                <p>{page.disclosure}</p>
              </section>
            )}
          </article>
          <aside aria-label="Contact DealMatch">{enquiry}</aside>
        </div>
      </main>
      <footer>
        <div className="dmSale_wrap">
          <a href="https://dealmatchtech.com">DealMatch Technology Limited <ArrowUpRight size={15} /></a>
          <nav aria-label="More links"><Link to="/">Marketplace</Link><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link></nav>
        </div>
      </footer>
    </div>
  )
}
