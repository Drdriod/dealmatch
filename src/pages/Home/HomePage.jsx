import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowRight, Building2, Check, Eye, Handshake, Lock, MapPin, Search, ShieldCheck } from 'lucide-react'
import { FlagIcon, MapPinIcon } from '@heroicons/react/24/outline'
import { heroIcon } from '@/components/ui/heroIcon'

const FlagMark = heroIcon(FlagIcon)
const PinMark = heroIcon(MapPinIcon)
import { FadeUp, StaggerChildren, StaggerItem } from '@/components/ui/ScrollReveal'
import AnimatedStat from '@/components/ui/AnimatedStat'
import FAQSection from '@/components/ui/FAQSection'
import TestimonialsSection from '@/components/ui/TestimonialsSection'
import HeroSearch from '@/components/home/HeroSearch'
import PhotoPlaceholder from '@/components/home/PhotoPlaceholder'
import FindOfferCard from '@/components/home/FindOfferCard'
import PostChoiceModal from '@/components/home/PostChoiceModal'
import PlacesRail from '@/components/home/PlacesRail'
import PeopleRail from '@/components/home/PeopleRail'
import HowItWorksFlip from '@/components/home/HowItWorksFlip'
import { useAuth } from '@/context/AuthContext'
import { fetchHomeCounts } from '@/data/homeRepository'
import { buildHomeStats } from '@/lib/homeStats'
import { prefetchRoutes } from '@/lib/prefetchRoutes'

// Stats are now fetched live from the database (see loadStats below) -
// no hardcoded numbers. A new platform should show its real, honest
// numbers rather than invented traction figures.


export default function HomePage() {
  const { isAuthenticated } = useAuth()
  const [stats, setStats] = useState(null) // null while loading - avoids flashing 0s
  const [showPostChoice, setShowPostChoice] = useState(false)

  // Hero image rotation - autoplay 6s, pause on hover/focus, per the brief.
  // Alternates Place/Person per the reference sheet (shortlet, plumber,
  // house rent, home lesson teacher) so the hero itself echoes "See the
  // place. See the person." rather than only ever showing one side.
  // Source resolution is ~800x280 (extracted from a reference composite,
  // not native photography) - fine for this rotation, but soft if
  // rendered very large on a big desktop monitor. Swap for true
  // 2400x1350 photography when available; same array, same rotation logic.
  const HERO_SLIDES = [
    { src: '/home/hero-place-shortlet.webp', title: 'Places to stay', note: 'Near you', alt: 'Bright shortlet apartment interior' },
    { src: '/home/hero-person-plumber.webp', title: 'Home repairs and trades', note: 'Skilled people nearby',   alt: 'Plumber at work' },
    { src: '/home/hero-place-house.webp',    title: 'Homes to rent', note: 'Near you',  alt: 'House available for rent' },
    { src: '/home/hero-person-teacher.webp', title: 'Tutors and teachers', note: 'Skilled people nearby',   alt: 'Teacher giving a home lesson' },
  ]
  const [heroIdx, setHeroIdx] = useState(0)
  const [heroPaused, setHeroPaused] = useState(false)
  useEffect(() => {
    if (HERO_SLIDES.length < 2 || heroPaused) return
    const t = setInterval(() => setHeroIdx(i => (i + 1) % HERO_SLIDES.length), 6000)
    return () => clearInterval(t)
  }, [heroPaused])

  useEffect(() => {
    loadRealStats()
  }, [])

  // Once the home page is up and the browser is idle, fetch the pages people open next so the
  // first click does not wait on a download.
  useEffect(() => {
    const next = [
      () => import('@/pages/Browse/BrowsePage'),
      () => import('@/pages/Property/PropertyPage'),
    ]
    if (!isAuthenticated) next.push(() => import('@/pages/Auth/AuthPage'))
    prefetchRoutes(next)
  }, [isAuthenticated])

  // Real, honest platform numbers - pulled live, never invented.
  // A new platform should show what it actually has, not fabricated traction.
  const loadRealStats = async () => {
    try {
      const [{ count: propertyCount }, { count: verifiedCount }, { count: soldCount }] = await fetchHomeCounts()

      // Numbers stay hidden until the milestone in src/lib/homeStats.js is reached: a small
      // count reads as "nobody uses this". Below it the page shows what the platform does.
      const tiles = buildHomeStats({ properties: propertyCount, verified: verifiedCount, sold: soldCount })
      setStats(tiles || 'mechanisms')
    } catch (err) {
      console.error('loadRealStats error:', err.message)
      // Fail gracefully -- mechanism badges, never fake or zero numbers
      setStats('mechanisms')
    }
  }

  return (
    <div className="bg-cream">

      {/* ── Hero: split layout. Copy + universal search on the left; a
           rotating Place/Person photo card on the right. Source photos are
           ~800x280 so they sit in a framed card (never full-bleed) where
           they stay sharp. Pauses on hover/focus, 6s autoplay. ───────── */}
      <section
        className="grid lg:grid-cols-[1.05fr_0.95fr] max-w-[1440px] mx-auto lg:min-h-[560px]"
        onMouseEnter={() => setHeroPaused(true)}
        onMouseLeave={() => setHeroPaused(false)}
        onFocus={() => setHeroPaused(true)}
        onBlur={() => setHeroPaused(false)}
      >
        <div className="self-center px-5 pt-8 pb-8 sm:px-7 lg:pl-[max(28px,calc((100vw-1240px)/2))] lg:pr-14 lg:py-14">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28, ease: 'easeOut' }}>
            <div className="eyebrow"><FlagMark size={15} /> Built for Nigeria</div>
            <h1 className="mt-4 text-[clamp(38px,10.5vw,50px)] sm:text-[clamp(48px,4.6vw,72px)] leading-[1.02] max-w-[720px] text-deep">
              <span className="block">Find the right match.</span>{' '}
              <span className="block">Make the right <em className="not-italic text-terracotta whitespace-nowrap">deal.</em></span>
            </h1>
            <p className="mt-5 mb-6 max-w-[560px] text-base sm:text-[17px] leading-relaxed text-deep/70">
              Discover opportunities, connect with the right people and find places that match what you're looking for. DealMatch makes discovery and transactions simpler, safer and more transparent.
            </p>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28, ease: 'easeOut', delay: 0.08 }}>
            <HeroSearch />
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28, ease: 'easeOut', delay: 0.14 }}
            className="mt-5 flex flex-wrap items-center gap-x-7 gap-y-3 text-xs font-semibold text-deep/70">
            <span className="inline-flex items-center gap-2"><Check size={16} className="text-terracotta" /> Free to search</span>
            <span className="inline-flex items-center gap-2"><ShieldCheck size={16} className="text-terracotta" /> Discover. Connect. Agree. Transact with confidence.</span>
            <button onClick={() => setShowPostChoice(true)} type="button"
              className="inline-flex items-center gap-1.5 text-deep font-bold border-b border-deep pb-0.5 hover:text-terracotta hover:border-terracotta transition-colors">
              Offer Something <ArrowRight size={13} />
            </button>
          </motion.div>
        </div>

        <div className="relative bg-forest-pale lg:bg-transparent lg:min-h-[560px] overflow-hidden">
          <div className="hidden lg:block absolute inset-0 bg-forest-pale" />
          <div className="relative h-full flex items-center lg:contents">
            <div className="relative w-full lg:contents">
              {/* One piece: the photo, with frosted-glass chips sitting inside it. The photo runs edge to edge
                  of its panel on every screen size. */}
              <div className="relative w-full aspect-[16/9] sm:aspect-[2/1] lg:aspect-auto lg:absolute lg:inset-0 overflow-hidden bg-cream-deep">
                {HERO_SLIDES.map((slide, i) => (
                  <img key={slide.src} src={slide.src} alt={i === heroIdx ? slide.alt : ''} aria-hidden={i !== heroIdx}
                    width="800" height="280" decoding="async"
                    loading={i === 0 ? 'eager' : 'lazy'} fetchPriority={i === 0 ? 'high' : 'auto'}
                    className="absolute inset-0 w-full h-full object-cover transition-opacity duration-700"
                    style={{ opacity: i === heroIdx ? 1 : 0 }} />
                ))}
                <div className="absolute inset-0 pointer-events-none" style={{ background: 'linear-gradient(180deg, rgba(23,52,40,0.18) 0%, transparent 35%, rgba(23,52,40,0.62) 100%)' }} />
                <div className="absolute top-4 right-4 sm:top-5 sm:right-5 lg:top-7 lg:right-7 flex items-center gap-2 rounded-[999px_999px_999px_8px] bg-forest-dark/40 backdrop-blur-xl border border-white/30 shadow-lg text-white text-[11px] font-bold py-1.5 pl-1.5 pr-4">
                  <span className="w-7 h-7 rounded-full bg-sun text-deep flex items-center justify-center"><PinMark size={14} /></span>
                  AI + location matched
                </div>
                <div className="absolute left-3 right-3 bottom-3 sm:left-5 sm:right-5 sm:bottom-5 lg:left-8 lg:right-8 lg:bottom-8 flex items-center gap-3.5 rounded-[28px_28px_28px_8px] bg-forest-dark/45 backdrop-blur-xl border border-white/30 shadow-lg p-3 pr-5 text-white">
                  <span className="w-11 h-11 flex-shrink-0 rounded-full bg-terracotta text-white flex items-center justify-center shadow-glow"><PinMark size={18} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-[14px] truncate">{HERO_SLIDES[heroIdx].title}</p>
                    <p className="flex items-center gap-1 text-[12px] text-white/85"><MapPin size={12} /> {HERO_SLIDES[heroIdx].note}</p>
                  </div>
                  <div className="flex gap-1.5" aria-hidden="true">
                    {HERO_SLIDES.map((_, i) => (
                      <span key={i} className={`h-1.5 rounded-full transition-all ${i === heroIdx ? 'w-4 bg-sun' : 'w-1.5 bg-white/50'}`} />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Trust bar: real numbers once there's real volume to show;
           until then, the mechanisms that make the platform safe, which
           are true on day one regardless of how many people use it. ── */}
      <section className="bg-forest text-white" aria-label="DealMatch trust features">
        <div className="max-w-[1240px] mx-auto px-5 sm:px-7 py-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-white/60 max-w-[220px]">Know when an account or listing has completed the applicable verification process</p>
          {stats === 'mechanisms' ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-10 gap-y-4">
              {[
                { icon: ShieldCheck, label: 'Identity verified' },
                { icon: Check,       label: 'Skill evidence reviewed' },
                { icon: Eye,         label: 'Property inspected' },
                { icon: Lock,        label: 'DealMatch Protection where eligible' },
              ].map((m, i) => (
                <div key={i} className="flex items-center gap-2.5 text-xs">
                  <m.icon size={19} className="text-sun flex-shrink-0" />
                  <span className="font-semibold leading-tight">{m.label}</span>
                </div>
              ))}
            </div>
          ) : stats ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 sm:gap-10">
              {stats.map((s, i) => <AnimatedStat key={i} value={s.value} suffix={s.suffix} label={s.label} />)}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 sm:gap-10">
              {[0,1,2,3].map(i => (
                <div key={i} className="animate-pulse">
                  <div className="h-6 w-16 rounded-lg mb-2 bg-white/10" />
                  <div className="h-3 w-20 rounded-lg bg-white/5" />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ── Two doors: "What are you here to do?" ───────────────────── */}
      <section className="pt-20 pb-6 px-5 sm:px-7">
        <div className="max-w-4xl mx-auto">
          <FadeUp>
            <p className="text-center font-display text-3xl sm:text-4xl mb-8" style={{ color: 'var(--dm-deep)' }}>
              Whatever brings you here, there's a place to start.
            </p>
          </FadeUp>
          <div className="grid sm:grid-cols-2 gap-4">
            <FindOfferCard
              variant="looking"
              icon={Search}
              title="Find"
              description="Looking for something? Tell us what you need and discover relevant matches."
              ctaLabel="Find What You Need"
              to="/search"
            />
            <FindOfferCard
              variant="offering"
              icon={Building2}
              title="Offer"
              description="Have something to offer? Put it in front of people actively looking for it."
              ctaLabel="Create an Offer"
              onClick={() => setShowPostChoice(true)}
            />
          </div>
        </div>
      </section>
      <PostChoiceModal open={showPostChoice} onClose={() => setShowPostChoice(false)} />

      {/* ── Trust section: deliberately scoped wording ("where escrow is
           enabled", "when a transaction uses escrow") rather than claiming
           universal protection - not every flow on the platform runs
           through escrow yet, and overstating that was the exact problem
           being fixed here. The 4-badge stats grid above already covers
           the broader "why trust us" stats; this is the plain-language
           explanation underneath it. ────────────────────────────────── */}
      <section className="py-16 px-5 sm:px-7">
        <div className="max-w-[1184px] mx-auto rounded-[22px] bg-white border border-line p-8 sm:p-12">
          <FadeUp>
            <span className="eyebrow">Trust</span>
            <h2 className="mt-3 mb-10 text-3xl sm:text-5xl leading-[1.05] text-deep max-w-2xl">Confidence should be part of every deal.</h2>
          </FadeUp>
          <StaggerChildren className="grid sm:grid-cols-3 gap-8">
            {[
              { icon: ShieldCheck, title: 'Verified',            body: 'Know when an account or listing has completed the applicable verification process.' },
              { icon: Lock,        title: 'Phone locked',        body: "Your contact details are protected by the platform's access rules." },
              { icon: Handshake,   title: 'DealMatch Protection', body: 'Eligible transactions have a structured payment and completion process.' },
            ].map((item, i) => (
              <StaggerItem key={i}>
                <div>
                  <div className="w-12 h-12 rounded-full flex items-center justify-center mb-4 bg-orange-pale">
                    <item.icon size={22} className="text-terracotta" />
                  </div>
                  <h3 className="text-xl mb-1.5 text-deep">{item.title}</h3>
                  <p className="text-sm leading-relaxed text-deep/70">{item.body}</p>
                </div>
              </StaggerItem>
            ))}
          </StaggerChildren>
        </div>
      </section>

      {/* ── Places near you / People near you ────────────────────────── */}
      <PlacesRail />
      <PeopleRail />

      {/* ── How DealMatch Works, brought back as motion instead of text:
           an auto-flipping, swipeable card sequence rather than the old
           static 3-tile grid that just repeated what the hero already
           said. ─────────────────────────────────────────────────────── */}
      <HowItWorksFlip />

      {/* ── Testimonials ─────────────────────────────────── */}
      <TestimonialsSection />

      {/* ── FAQ ──────────────────────────────────────────── */}
      <FAQSection />

      {/* ── CTA ──────────────────────────────────────────── */}
      <section className="py-20 sm:py-24 px-5 sm:px-7 bg-orange-pale text-center">
        <FadeUp>
          <span className="eyebrow">Start with one search</span>
          <h2 className="mt-4 mx-auto max-w-[720px] text-[40px] sm:text-6xl leading-[1.02] text-deep">Your next deal starts with a match.</h2>
          <p className="mx-auto mt-5 mb-2 max-w-[580px] text-deep/70 leading-relaxed">
            Whether you're looking for something or have something to offer, start with DealMatch.
          </p>
          <p className="text-sm font-bold mb-8 text-terracotta-dark">Every deal starts with a match.</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center items-stretch sm:items-center">
            <Link to={isAuthenticated ? '/start' : '/auth?tab=signup'} className="inline-flex items-center justify-center gap-2 rounded-full bg-terracotta text-white font-bold px-8 py-4 hover:bg-terracotta-dark transition-colors">
              Create an Offer <ArrowRight size={16} />
            </Link>
            <Link to="/search" className="btn-outline inline-flex items-center justify-center">Find Your Match</Link>
          </div>
        </FadeUp>
      </section>
    </div>
  )
}
