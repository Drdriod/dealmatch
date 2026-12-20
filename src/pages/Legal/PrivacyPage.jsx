export default function PrivacyPage() {
  return (
    <div className="min-h-screen pt-20 pb-16" style={{ backgroundColor: 'var(--dm-paper)' }}>
      <div className="max-w-2xl mx-auto px-6">
        <h1 className="font-display font-black text-3xl mb-2" style={{ color: 'var(--dm-deep)' }}>Privacy Policy</h1>
        <p className="text-xs mb-8" style={{ color: 'var(--dm-warm)' }}>Last updated: 20 December 2026</p>
        <p className="mb-5">Review optional storage and diagnostics in our <a href="/cookies" className="underline">Cookie Policy</a>. Use Cookie settings in the footer to withdraw your choice.</p>
        {[
          { title: '1. Who handles your information', body: 'DealMatch Technology Limited (RC 9655308), Uyo, Akwa Ibom State, Nigeria, operates this marketplace. Email info@dealmatch.com.ng for privacy requests.' },
          { title: '2. Accounts and matching', body: 'We use your contact details, location, preferences, listings, messages and requests to provide the services you ask for and take steps towards transactions. WhatsApp requests include your number, first name and message. Without required information we may be unable to complete the service.' },
          { title: '3. Verification and safety', body: 'Verification may involve ID documents, a selfie or a live face check. Check the verification instructions before submitting. We use activity records, reports and dispute evidence for our legitimate interests in preventing fraud, protecting users and resolving complaints.' },
          { title: '4. Sharing and payments', body: 'Visitors can see public listings. Keep private information out of descriptions and photos. A contact fee may unlock listing details. It does not fund a purchase. Participants receive details needed to complete the deal. We use payment references and payout details to process transactions and meet legal recordkeeping duties.' },
          { title: '5. Service providers', body: 'Hosting, storage, messaging, verification and payment providers may process relevant details. These include Supabase for storage and Flutterwave where used for payments. Data may be processed outside Nigeria. Contact us about the destination and transfer safeguards for your data. We do not sell personal data.' },
          { title: '6. Retention and deletion', body: 'Retention depends on account activity, verification, unsettled transactions, disputes and legal duties. Start deletion from Profile or dealmatch.com.ng/delete-account. Open transactions can delay closure. Financial records may be retained for accounting and disputes. Contact us if you cannot sign in.' },
          { title: '7. Your rights', body: 'You may request access, correction, deletion, restriction, portability or human consideration of significant automated decisions where applicable. You can object to processing and withdraw consent without affecting earlier lawful use. Email info@dealmatch.com.ng or complain to the Nigeria Data Protection Commission at ndpc.gov.ng. Never send passwords or one-time codes.' },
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
