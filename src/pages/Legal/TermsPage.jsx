import { usePlatformFees, feeText, escrowFeeSentence } from '@/lib/platformFees'

// Change this date only when the wording below changes. It used to print the current year, which
// made the terms look newly revised on every 1 January and said nothing about the real revision.
const LAST_UPDATED = '20 December 2026'

export default function TermsPage() {
  // Fee numbers come from the platform fee registry, so the terms always match
  // what the app charges. Shown as Loading until the registry loads.
  const { fees, error } = usePlatformFees()
  const pending = fees || error ? 'unavailable' : 'loading'
  const rate = (key) => feeText(fees, key) ?? pending
  const escrowSentence = escrowFeeSentence(fees) ?? `${pending}.`

  return (
    <div className="min-h-screen pt-20 pb-16" style={{ backgroundColor: 'var(--dm-paper)' }}>
      <div className="max-w-2xl mx-auto px-6">
        <h1 className="font-display font-black text-3xl mb-2" style={{ color: 'var(--dm-deep)' }}>Terms of Service</h1>
        <p className="text-xs mb-8" style={{ color: 'var(--dm-warm)' }}>Last updated: {LAST_UPDATED}</p>
        {[
          { title: '1. Acceptance', body: 'By using DealMatch you agree to these terms. If you do not agree, please do not use the platform.' },
          { title: '2. Platform Use', body: 'DealMatch Technology Limited connects people with properties and service providers. Verify the listing, provider, price and terms before you commit. A listing does not transfer title or guarantee performance.' },
          { title: '3. Platform Service Fee', body: `Current platform rates where applicable are ${rate('sale_escrow')} for sales, ${rate('rental_escrow')} for rentals and ${rate('hotel_booking')} for hotels and short stays. Service bookings and access to listing contacts may carry separate fees. Check the total and who pays before confirming. If fees are unclear or unavailable, ask us before paying.` },
          { title: '4. Transaction payments', body: `For eligible transactions check who receives the funds, release conditions, deadlines and refund terms before paying. Rental and sale fee split — ${escrowSentence} A contact fee is separate from the transaction payment. Report problems promptly through the transaction page and retain your receipt.` },
          { title: '5. Verification', body: 'We verify users through photo upload and live face check. Verified badges indicate completed verification but do not guarantee identity. Always conduct due diligence before closing any deal.' },
          { title: '6. Liability', body: 'Contact support with the transaction reference and a description of the issue. The outcome depends on the facts, applicable terms and law. Nothing here removes consumer rights or remedies that cannot lawfully be excluded.' },
          { title: '7. Contact', body: 'For support or complaints email info@dealmatch.com.ng.' },
        ].map(s => (
          <div key={s.title} className="mb-6">
            <h2 className="font-display font-black text-lg mb-2" style={{ color: 'var(--dm-deep)' }}>{s.title}</h2>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--dm-bark)' }}>{s.body}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
