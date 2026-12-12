import React, { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'motion/react'
import { Bath, Bed, CheckCircle, Heart, Home, Key, Lock, MapPin, MessageCircle, PartyPopper, Phone, Search, ShieldCheck, X } from 'lucide-react'
import { recordSwipe } from '@/lib/supabase'
import { fetchActivePlaces, fetchHostVerification, insertRentalEnquiry } from '@/data/rentalsRepository'
import { PLACE_TYPES, PLACE_TYPE_LABEL, isSaleListing, placeBadge, priceSuffix, emptyListPath } from '@/lib/placeTypes'
import useCategoryTree from '@/hooks/useCategoryTree'
import { placeGroups, categoryIdsFor } from '@/lib/placeCategories'
import { fetchPropertyContact } from '@/data/propertyDetailRepository'
import { useAuth } from '@/context/AuthContext'
import SwipeCard from '@/components/matching/SwipeCard'
import PropertyReserveModal from '@/components/ui/PropertyReserveModal'
import UnlockContactButton from '@/components/ui/UnlockContactButton'
import toast from 'react-hot-toast'

const formatPrice = (n) => n ? `₦${Number(n).toLocaleString()}` : '₦0'

const TYPES    = PLACE_TYPES
const SUBTYPES = ['All Types','Apartment','Self-Contain','Room & Parlour','Duplex','Bungalow','Studio']
const STATES   = ['All States','Lagos','Abuja','Rivers','Akwa Ibom','Delta','Oyo','Anambra','Enugu','Edo']

// ─── Interest Form Modal ───────────────────────────────────
// FIX (trace item 7-b): this modal used to save the enquiry and then open
// wa.me directly - the entire rest of the deal (agreeing terms, paying,
// moving in) happened off-platform over WhatsApp, with no escrow and no
// server-side payment enforcement whatsoever (violates item 3/6 of the
// fix request: a service must never be released - here, a landlord's
// contact and an agreed move-in - without a corresponding payment
// actually landing first). The enquiry save is harmless lead-capture and
// stays; what changes is what happens next: instead of an instant
// WhatsApp handoff, the tenant is routed into the SAME escrow-gated
// reserve flow PropertyPage.jsx already uses for sales (PropertyReserveModal
// -> start_property_escrow_payment -> Flutterwave -> webhook confirms
// `funded` -> get_property_contact() only then returns a real number).
// `properties` is the same table for sale/rental/shortlet rows, so this
// infrastructure applies here unchanged.
function InterestModal({ rental, onClose }) {
  const { profile, user } = useAuth()
  const [form, setForm] = useState({
    name:    profile?.full_name || '',
    phone:   profile?.phone     || '',
    email:   user?.email        || '',
    message: '',
    moveIn:  '',
    duration: '12',
  })
  const [sending, setSending] = useState(false)
  const [sent,    setSent]    = useState(false)
  const [showReserve, setShowReserve] = useState(false)
  const [contact, setContact] = useState(null)
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const checkContact = async () => {
    const { data } = await fetchPropertyContact(rental.id)
    setContact(Array.isArray(data) ? data[0] || null : data || null)
  }

  useEffect(() => { checkContact() }, [rental.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleSend = async () => {
    if (!form.name || !form.phone) { toast.error('Name and phone are required'); return }
    setSending(true)

    // Save enquiry to Supabase - this is a lead signal only, it does NOT
    // reveal any contact details or move the deal forward on its own.
    try {
      const { error } = await insertRentalEnquiry({
        property_id:  rental.id,
        user_id:      user?.id || null, // null for a true guest with no session -- attribution only when signed in
        tenant_name:  form.name,
        tenant_phone: form.phone,
        tenant_email: form.email,
        move_in_date: form.moveIn || null,
        duration:     form.duration,
        message:      form.message,
      })
      // The database caps enquiries per person (5 an hour). Say so instead of pretending it was sent.
      if (error && /too many enquiries/i.test(error.message || '')) {
        toast.error('You have sent several enquiries already. Please try again in a while.')
        setSending(false)
        return
      }
    } catch {}

    setSending(false)
    setSent(true)
  }

  const handleContactClick = () => {
    if (!user) { toast.error('Sign in to continue'); return }
    if (contact?.phone) {
      const msg = encodeURIComponent(`Hi, I'm interested in *"${rental.title}"* on DealMatch - I've secured it through escrow. Let's arrange move-in.`)
      window.open('https://wa.me/' + contact.phone.replace(/\D/g, '') + '?text=' + msg, '_blank')
      return
    }
    setShowReserve(true)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-4"
      style={{ backgroundColor:'rgba(23,33,27,0.88)', backdropFilter:'blur(10px)' }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <motion.div initial={{ opacity:0, y:40 }} animate={{ opacity:1, y:0 }}
        className="w-full max-w-md rounded-3xl overflow-hidden flex flex-col"
        style={{ backgroundColor:'var(--dm-paper)', maxHeight:'90vh' }}>

        <div className="p-5 border-b flex items-center justify-between" style={{ borderColor:'var(--dm-line)' }}>
          <div>
            <h3 className="font-display font-black text-lg" style={{ color:'var(--dm-deep)' }}>Express Interest </h3>
            <p className="text-xs mt-0.5 truncate" style={{ color:'var(--dm-warm)' }}>{rental.title}</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center"
            style={{ backgroundColor:'rgba(23,33,27,0.08)' }}>
            <X size={14} style={{ color:'var(--dm-bark)' }} />
          </button>
        </div>

        {sent ? (
          <div className="p-8 text-center">
            <div className="flex justify-center mb-4">
              {contact?.phone
                ? <CheckCircle size={48} className="text-green-600" />
                : <Lock size={40} style={{ color: 'var(--dm-terracotta)' }} />}
            </div>
            <h3 className="font-display font-black text-xl mb-2" style={{ color:'var(--dm-deep)' }}>
              {contact?.phone ? 'Interest Recorded!' : 'One Step Left'}
            </h3>
            <p className="text-sm mb-6" style={{ color:'var(--dm-warm)' }}>
              {contact?.phone
                ? "You're already a party to a funded transaction on this listing - contact is unlocked."
                : 'The landlord\'s contact stays protected until your reservation is secured through DealMatch escrow - this keeps the deposit and move-in date safe for both sides, no off-platform payment required.'}
            </p>
            <div className="flex items-center gap-2 justify-center text-xs mb-6" style={{ color:'var(--dm-sage)' }}>
              <ShieldCheck size={14} /> Protected by DealMatch escrow
            </div>
            {contact?.phone ? (
              <button onClick={handleContactClick} className="btn-primary w-full py-3 flex items-center justify-center gap-2">
                <Phone size={14} /> Message the landlord
              </button>
            ) : (
              <div className="space-y-2">
                {/* Two paths, same destination (a real contact reveal via
                    get_property_contact): reserve through escrow to
                    actually secure the place, or spend a small credit
                    (item 2) just to ask the landlord a question first
                    without committing to anything yet. */}
                <button onClick={() => setShowReserve(true)} className="btn-primary w-full py-3 flex items-center justify-center gap-2">
                  <Lock size={14} /> Reserve & unlock contact
                </button>
                <div className="flex justify-center">
                  <UnlockContactButton targetType="property" targetId={rental.id} onUnlocked={() => checkContact()} />
                </div>
              </div>
            )}
            <button onClick={onClose} className="w-full py-3 mt-2 text-sm font-semibold" style={{ color:'var(--dm-warm)' }}>Not now</button>
          </div>
        ) : (
          <div className="overflow-y-auto flex-1 p-5 space-y-4">
            {/* Property summary */}
            <div className="rounded-2xl p-3 flex gap-3" style={{ backgroundColor:'rgba(200,95,45,0.06)', border:'1px solid rgba(200,95,45,0.2)' }}>
              <div className="flex-1">
                <p className="font-semibold text-sm" style={{ color:'var(--dm-deep)' }}>{rental.title}</p>
                <p className="text-xs" style={{ color:'var(--dm-warm)' }}>{rental.city}, {rental.state}</p>
              </div>
              <p className="font-black text-base" style={{ color:'var(--dm-terracotta)' }}>{formatPrice(rental.price)}/yr</p>
            </div>

            {[
              { label:'Your Name *',  key:'name',  type:'text',  placeholder:'Full name' },
              { label:'Phone *',      key:'phone', type:'tel',   placeholder:'+234 800 000 0000' },
              { label:'Email',        key:'email', type:'email', placeholder:'Optional' },
            ].map(f => (
              <div key={f.key}>
                <label className="text-xs font-bold uppercase tracking-wider mb-1.5 block" style={{ color: 'rgba(23,33,27,0.7)' }}>{f.label}</label>
                <input type={f.type} value={form[f.key]} onChange={set(f.key)} placeholder={f.placeholder}
                  className="input text-sm" style={{ backgroundColor:'white', color:'var(--dm-deep)' }} />
              </div>
            ))}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider mb-1.5 block" style={{ color: 'rgba(23,33,27,0.7)' }}>Move-in Date</label>
                <input type="date" value={form.moveIn} onChange={set('moveIn')} min={new Date().toISOString().split('T')[0]}
                  className="input text-sm" style={{ backgroundColor:'white', color:'var(--dm-deep)' }} />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider mb-1.5 block" style={{ color: 'rgba(23,33,27,0.7)' }}>Duration</label>
                <select value={form.duration} onChange={set('duration')} className="select text-sm"
                  style={{ backgroundColor:'white', color:'var(--dm-deep)' }}>
                  {[1,3,6,12,24].map(n => <option key={n} value={n}>{n} month{n>1?'s':''}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider mb-1.5 block" style={{ color: 'rgba(23,33,27,0.7)' }}>Message (optional)</label>
              <textarea value={form.message} onChange={set('message')} rows={3}
                placeholder="Tell the landlord about yourself..."
                className="input resize-none text-sm" style={{ backgroundColor:'white', color:'var(--dm-deep)' }} />
            </div>

            <button onClick={handleSend} disabled={sending || !form.name || !form.phone}
              className="btn-primary w-full py-4"
              style={{ opacity: (!form.name || !form.phone) ? 0.5 : 1 }}>
              {sending ? 'Sending...' : 'Continue →'}
            </button>
          </div>
        )}
      </motion.div>

      {showReserve && (
        <PropertyReserveModal
          property={rental}
          onClose={() => setShowReserve(false)}
          onFunded={() => { setShowReserve(false); checkContact() }}
        />
      )}
    </div>
  )
}

// ─── Rental List Card ──────────────────────────────────────
function RentalCard({ rental, onInterest }) {
  const img = rental.images?.find(i => i?.is_primary)?.url || rental.images?.[0]?.url
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.35 }}
      whileHover={{ y: -4 }}
      className="rounded-3xl overflow-hidden"
      style={{ backgroundColor: 'white', border: '1px solid var(--dm-line)', boxShadow: '0 4px 24px rgba(23,33,27,0.06)' }}
    >
      <div className="h-48 relative">
        {img
          ? <img src={img} alt={rental.title} className="w-full h-full object-cover" />
          : <div className="w-full h-full flex items-center justify-center" style={{ backgroundColor:'rgba(200,95,45,0.08)' }}><Home size={24} className="text-terracotta" /></div>
        }
        {rental.hostVerified && (
          <div className="absolute top-3 left-3 px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wide"
            style={{ backgroundColor: 'var(--dm-terracotta)', color: 'white' }}>
            Verified Host
          </div>
        )}
        <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[10px] font-bold"
          style={{ backgroundColor: 'rgba(26,20,16,0.6)', color:'white', backdropFilter: 'blur(4px)' }}>
          {placeBadge(rental)}
        </div>
      </div>
      <div className="p-5">
        <h3 className="font-display font-black text-base mb-1" style={{ color:'var(--dm-deep)' }}>{rental.title}</h3>
        <div className="flex items-center gap-1 text-xs mb-3" style={{ color:'var(--dm-warm)' }}>
          <MapPin size={11} style={{ color:'var(--dm-terracotta)' }} />
          <span>{rental.city}, {rental.state}</span>
        </div>
        <div className="flex gap-2 mb-3 text-[10px] font-bold uppercase tracking-wide">
          {rental.verified_at && <span className="px-2 py-0.5 rounded-full" style={{ backgroundColor:'rgba(23,33,27,0.08)', color:'var(--dm-deep)' }}>Verified</span>}
          <span className="px-2 py-0.5 rounded-full" style={{ backgroundColor:'rgba(200,95,45,0.1)', color:'var(--dm-terracotta)' }}>Available</span>
        </div>
        <div className="flex items-center justify-between mb-4">
          <p className="font-black text-lg" style={{ color:'var(--dm-terracotta)' }}>
            {formatPrice(rental.price)}
            <span className="text-xs font-normal" style={{ color:'var(--dm-warm)' }}>
              {priceSuffix(rental)}
            </span>
          </p>
          <div className="flex items-center gap-3 text-xs" style={{ color:'var(--dm-warm)' }}>
            {rental.property_type === 'land' && rental.size_sqm && <span>{Number(rental.size_sqm).toLocaleString()} sqm</span>}
            {rental.bedrooms  && <span className="flex items-center gap-0.5"><Bed size={10} /> {rental.bedrooms}bd</span>}
            {rental.bathrooms && <span className="flex items-center gap-0.5"><Bath size={10} /> {rental.bathrooms}ba</span>}
          </div>
        </div>
        {isSaleListing(rental) ? (
          <Link to={`/property/${rental.id}`}
            className="w-full py-3 rounded-full text-sm font-bold flex items-center justify-center gap-2 transition-transform hover:scale-[1.02]"
            style={{ backgroundColor:'var(--dm-terracotta)', color:'white' }}>
            View details
          </Link>
        ) : (
          <button onClick={() => onInterest(rental)}
            className="w-full py-3 rounded-full text-sm font-bold flex items-center justify-center gap-2 transition-transform hover:scale-[1.02]"
            style={{ backgroundColor:'var(--dm-terracotta)', color:'white' }}>
            <MessageCircle size={14} /> I'm Interested
          </button>
        )}
      </div>
    </motion.div>
  )
}

// ─── Main Page ─────────────────────────────────────────────
export default function RentalsPage() {
  const { user }    = useAuth()
  const [rentals,   setRentals]   = useState([])
  const [loading,   setLoading]   = useState(true)
  const [search,    setSearch]    = useState('')
  const [type,      setType]      = useState('All')
  const [subtype,   setSubtype]   = useState('All Types')
  const [stateF,    setStateF]    = useState('All States')
  const [viewMode,  setViewMode]  = useState('grid')
  const [interest,  setInterest]  = useState(null)
  const [swipeQ,    setSwipeQ]    = useState([])
  const [loadError, setLoadError] = useState(false)
  // What kind of place: a group (Residential, Land...) and, inside it, one subcategory.
  const { tree } = useCategoryTree()
  const [kindGroup, setKindGroup] = useState('')
  const [kindLeaf,  setKindLeaf]  = useState('')
  const groups   = placeGroups(tree)
  const openKind = groups.find(g => g.slug === kindGroup)
  const kindIds  = categoryIdsFor(tree, kindLeaf || kindGroup)
  const kindKey  = kindIds ? kindIds.join(',') : ''

  useEffect(() => { loadRentals() }, [type, stateF, kindKey])

  const loadRentals = async () => {
    setLoading(true)
    setLoadError(false)
    let list = []
    try {
      // Do not wait forever on a weak connection: after 12 seconds show the retry message.
      const { data, error } = await Promise.race([
        fetchActivePlaces(type, stateF, kindIds),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 12000)),
      ])
      if (error) throw error
      list = data || []
    } catch {
      setLoadError(true)
      setRentals([])
      setSwipeQ([])
      setLoading(false)
      return
    }

    // Verified Host badge reflects the seller's real identity verification
    // status - never shown unless it's actually true.
    const sellerIds = [...new Set(list.map(r => r.seller_id).filter(Boolean))]
    if (sellerIds.length > 0) {
      const { data: sellers } = await fetchHostVerification(sellerIds)
      list = list.map(r => ({
        ...r,
        hostVerified: sellers?.find(s => s.id === r.seller_id)?.identity_verification_status === 'approved',
      }))
    }

    setRentals(list)
    setSwipeQ([...list])
    setLoading(false)
  }

  const filtered = rentals.filter(r => {
    const ms = !search || r.title?.toLowerCase().includes(search.toLowerCase()) || r.city?.toLowerCase().includes(search.toLowerCase())
    const mt = subtype === 'All Types' || r.property_type === subtype.toLowerCase().replace(' & ', '_')
    return ms && mt
  })

  const handleSwipe = useCallback((action, property) => {
    setSwipeQ(q => q.filter(p => p.id !== property.id))
    if (action === 'like') {
      if (user) recordSwipe({ userId: user.id, propertyId: property.id, action:'like' })
      toast.success('Added to matches!')
    }
  }, [user])

  return (
    <div className="min-h-screen pt-20 pb-16" style={{ backgroundColor:'var(--dm-cream-deep)' }}>
      <div className="max-w-6xl mx-auto px-4">

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-5">
          <div className="min-w-0">
            <motion.h1 initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} transition={{ duration:0.42, ease:[0.22,1,0.36,1] }} className="font-display text-2xl font-black" style={{ color:'var(--dm-deep)' }}>Find a place that fits.</motion.h1>
            <p className="text-xs mt-0.5" style={{ color:'var(--dm-warm)' }}>Discover available places, explore your options and connect with the right match.</p>
          </div>
          {/* View toggle */}
          <div className="flex self-start shrink-0 rounded-xl overflow-hidden border" style={{ borderColor:'var(--dm-line)' }}>
            {[['grid','Grid'],['swipe','Swipe']].map(([v,l]) => (
              <button key={v} onClick={() => setViewMode(v)}
                className="px-3 py-2 text-xs font-semibold transition-all"
                style={{ backgroundColor: viewMode === v ? 'var(--dm-deep)' : 'white', color: viewMode === v ? 'white' : 'var(--dm-warm)' }}>
                {l}
              </button>
            ))}
          </div>
        </div>

        {/* Search */}
        <div className="relative mb-3">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2" style={{ color:'var(--dm-warm)' }} />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="What kind of place are you looking for?"
            className="input pl-11 text-sm" style={{ backgroundColor:'white', color:'var(--dm-deep)' }} />
        </div>

        {/* Filters row 1 - kind of place (groups from the database, then subcategories) */}
        {groups.length > 0 && (
          <div className="mb-2">
            <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth:'none' }} role="group" aria-label="Kind of place">
              {[{ slug:'', name:'All kinds' }, ...groups].map(g => (
                <button key={g.slug || 'all'} onClick={() => { setKindGroup(g.slug); setKindLeaf('') }}
                  className="px-3 py-2 rounded-full text-xs font-semibold whitespace-nowrap border flex-shrink-0 transition-all"
                  style={{
                    backgroundColor: kindGroup === g.slug ? 'var(--dm-deep)' : 'white',
                    color:           kindGroup === g.slug ? 'white' : 'var(--dm-bark)',
                    borderColor:     kindGroup === g.slug ? 'var(--dm-deep)' : 'var(--dm-line)',
                  }}>{g.name}</button>
              ))}
            </div>
            {openKind && (
              <div className="flex gap-2 overflow-x-auto pt-2 pb-1" style={{ scrollbarWidth:'none' }} role="group" aria-label={openKind.name}>
                {[{ slug:'', name:`All ${openKind.name}` }, ...openKind.children].map(c => (
                  <button key={c.slug || 'all'} onClick={() => setKindLeaf(c.slug)}
                    className="px-3 py-1.5 rounded-full text-[11px] font-semibold whitespace-nowrap border flex-shrink-0 transition-all"
                    style={{
                      backgroundColor: kindLeaf === c.slug ? 'var(--dm-terracotta)' : 'white',
                      color:           kindLeaf === c.slug ? 'white' : 'var(--dm-bark)',
                      borderColor:     kindLeaf === c.slug ? 'var(--dm-terracotta)' : 'var(--dm-line)',
                    }}>{c.name}</button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Filters row 2 - state */}
        <div className="flex gap-2 overflow-x-auto mb-5 pb-1" style={{ scrollbarWidth:'none' }}>
          {STATES.map(s => (
            <button key={s} onClick={() => setStateF(s)}
              className="px-3 py-2 rounded-full text-xs font-semibold whitespace-nowrap border flex-shrink-0 transition-all"
              style={{
                backgroundColor: stateF === s ? 'var(--dm-deep)' : 'white',
                color:           stateF === s ? 'white' : 'var(--dm-bark)',
                borderColor:     stateF === s ? 'var(--dm-deep)' : 'var(--dm-line)',
              }}>{s}</button>
          ))}
        </div>

        {loading ? (
          <div className="text-center py-16" role="status" style={{ color:'var(--dm-warm)' }}>
            <div className="flex justify-center mb-3"><Key size={40} className="text-terracotta animate-bounce" /></div>
            <p className="text-sm">Finding places...</p>
          </div>
        ) : loadError ? (
          <div className="rounded-2xl p-10 text-center border" style={{ backgroundColor:'var(--dm-paper)', borderColor:'var(--dm-line)' }}>
            <p className="font-semibold text-sm mb-1" style={{ color:'var(--dm-deep)' }}>We could not load places right now.</p>
            <p className="text-xs mb-4" style={{ color:'var(--dm-warm)' }}>Check your connection and try again.</p>
            <button onClick={loadRentals} className="btn-primary inline-flex px-6 py-2.5 text-sm">Try again</button>
          </div>
        ) : (
          <>
            {/* ── Swipe mode ── */}
            {viewMode === 'swipe' && (
              swipeQ.length > 0 ? (
                <div className="relative" style={{ height:540 }}>
                  {[...swipeQ].reverse().slice(0, 3).map((r, i, arr) => {
                    const isTop = i === arr.length - 1
                    const offset = arr.length - 1 - i
                    return (
                      <div key={r.id} style={{ position:'absolute', inset:0, transform:`scale(${1 - offset * 0.04}) translateY(${offset * -10}px)`, transformOrigin:'bottom center', zIndex:i, pointerEvents: isTop ? 'auto' : 'none' }}>
                        {isTop
                          ? <SwipeCard property={r} matchScore={null} matchReasons={[]} onSwipe={handleSwipe} />
                          : <div className="rounded-3xl w-full h-full opacity-50" style={{ backgroundColor:'var(--dm-paper)', border:'1px solid var(--dm-line)' }} />
                        }
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="rounded-3xl p-10 text-center" style={{ backgroundColor:'var(--dm-paper)' }}>
                  {filtered.length === 0 ? (
                    <>
                      <div className="flex justify-center mb-4"><Home size={48} className="text-terracotta" /></div>
                      <h3 className="font-display font-black text-xl mb-2" style={{ color:'var(--dm-deep)' }}>No places here yet</h3>
                      <p className="text-xs mb-4" style={{ color:'var(--dm-warm)' }}>Tell us what you need and verified providers can come to you, or list a place of your own.</p>
                      <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                        <Link to="/request" className="btn-primary px-8 py-3 text-sm">Post a request</Link>
                        <Link to={emptyListPath(type)} className="text-sm font-bold px-8 py-3 rounded-full border" style={{ borderColor:'var(--dm-terracotta)', color:'var(--dm-terracotta)' }}>List a place</Link>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex justify-center mb-4"><PartyPopper size={48} className="text-gold" /></div>
                      <h3 className="font-display font-black text-xl mb-2" style={{ color:'var(--dm-deep)' }}>You've seen everything!</h3>
                      <p className="text-xs mb-4" style={{ color:'var(--dm-warm)' }}>Got a place of your own to rent out? List it and reach verified seekers.</p>
                      <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                        <button onClick={loadRentals} className="btn-primary px-8 py-3 text-sm">Refresh</button>
                        <Link to={emptyListPath(type)} className="text-sm font-bold px-8 py-3 rounded-full border" style={{ borderColor:'var(--dm-terracotta)', color:'var(--dm-terracotta)' }}>List a place</Link>
                      </div>
                    </>
                  )}
                </div>
              )
            )}

            {/* ── Grid mode ── */}
            {viewMode === 'grid' && (
              filtered.length === 0 ? (
                <div className="rounded-2xl p-10 text-center border" style={{ backgroundColor:'var(--dm-paper)', borderColor:'var(--dm-line)' }}>
                  <div className="flex justify-center mb-3"><Home size={40} className="text-terracotta" /></div>
                  <p className="font-semibold text-sm mb-1" style={{ color:'var(--dm-deep)' }}>No matching places found yet. Try adjusting your search.</p>
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-4">
                    <button onClick={() => { setSearch(''); setType('All'); setStateF('All States'); setKindGroup(''); setKindLeaf('') }} className="btn-primary inline-flex px-6 py-2.5 text-sm">Update Search</button>
                    <Link to="/request" className="text-sm font-bold px-6 py-2.5 rounded-full border" style={{ borderColor:'var(--dm-line)', color:'var(--dm-deep)' }}>Post a request</Link>
                    <Link to={emptyListPath(type)} className="text-sm font-bold px-6 py-2.5 rounded-full border" style={{ borderColor:'var(--dm-terracotta)', color:'var(--dm-terracotta)' }}>{type === 'Buy' || type === 'Land' ? 'List a property for sale' : 'List a place'}</Link>
                  </div>
                </div>
              ) : (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {filtered.map(r => <RentalCard key={r.id} rental={r} onInterest={setInterest} />)}
                </div>
              )
            )}
          </>
        )}
      </div>

      <AnimatePresence>
        {interest && <InterestModal rental={interest} onClose={() => setInterest(null)} />}
      </AnimatePresence>
    </div>
  )
}
