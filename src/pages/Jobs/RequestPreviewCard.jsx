import React from 'react'
import { MapPin, Wallet, Lock, Zap, Gavel } from 'lucide-react'

// Shows the request the way a provider will first see it, updating as the person types.
// It uses only what they typed plus the two existing explanations of each mode. It makes
// no promise about response times, because there is no data behind one yet.
export default function RequestPreviewCard({ description, location, budget, mode }) {
  const isBook = mode === 'book'
  const amount = Number(budget)
  const hasBudget = Number.isFinite(amount) && amount > 0
  const empty = !description?.trim() && !location?.trim() && !hasBudget
  return (
    <aside className="hidden md:block rounded-3xl border p-5 mt-1" aria-label="Preview of your request"
      style={{ backgroundColor: 'white', borderColor: 'var(--dm-line)', boxShadow: '0 4px 24px rgba(23,33,27,0.06)' }}>
      <p className="text-[10px] font-bold uppercase tracking-wide mb-3" style={{ color: 'var(--dm-warm)' }}>
        How providers will see it
      </p>
      <p className="font-display font-bold text-base mb-3 break-words" style={{ color: description?.trim() ? 'var(--dm-deep)' : 'rgba(23,33,27,0.4)' }}>
        {description?.trim() || 'What you need will show here'}
      </p>
      <div className="space-y-1.5 text-xs mb-4" style={{ color: 'var(--dm-warm)' }}>
        <p className="flex items-center gap-1.5"><MapPin size={13} style={{ color: 'var(--dm-terracotta)' }} aria-hidden="true" />
          <span className="break-words min-w-0">{location?.trim() || 'Location'}</span></p>
        <p className="flex items-center gap-1.5"><Wallet size={13} style={{ color: 'var(--dm-terracotta)' }} aria-hidden="true" />
          {hasBudget ? `₦${amount.toLocaleString('en-NG')}${isBook ? ' fixed' : ' starting'}` : (isBook ? 'Your fixed budget' : 'Budget: flexible')}</p>
        <p className="flex items-center gap-1.5">
          {isBook ? <Zap size={13} style={{ color: 'var(--dm-terracotta)' }} aria-hidden="true" /> : <Gavel size={13} style={{ color: 'var(--dm-terracotta)' }} aria-hidden="true" />}
          {isBook ? 'Nearest available provider is told right away' : 'Providers send price offers you can compare'}</p>
      </div>
      <p className="text-xs pt-3 border-t" style={{ color: 'var(--dm-warm)', borderColor: 'var(--dm-line)' }}>
        <Lock size={11} className="inline mr-1 -mt-0.5" aria-hidden="true" />
        Your phone number stays hidden.
      </p>
      {empty ? <p className="sr-only">Start typing and this preview fills in.</p> : null}
    </aside>
  )
}
