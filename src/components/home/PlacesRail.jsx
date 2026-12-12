import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import Rail from './Rail'
import PlaceCard from '@/components/cards/PlaceCard'
import { fetchPlacesNearYou } from '@/lib/homeFeed'

export default function PlacesRail() {
  const [places, setPlaces] = useState(null) // null = loading

  useEffect(() => { fetchPlacesNearYou(8).then(setPlaces) }, [])

  // No listings yet: hide the section instead of showing an empty state.
  // Show nothing until the answer is in, and nothing if there is none. Rendering a loading
  // skeleton first made the whole section flash and then vanish while the platform has no listings.
  if (places === null || places.length === 0) return null

  return (
    <section className="py-10 px-6" style={{ backgroundColor: 'var(--dm-cream-deep)' }}>
      <div className="max-w-6xl mx-auto">
        <div className="flex items-end justify-between mb-5">
          <div>
            <h2 className="font-display text-3xl" style={{ color: 'var(--dm-deep)' }}>Places near you</h2>
            <p className="text-sm mt-0.5" style={{ color: 'var(--dm-warm)' }}>Places and homes worth seeing.</p>
          </div>
          <Link to="/places" className="hidden sm:flex items-center gap-1 text-sm font-semibold flex-shrink-0" style={{ color: 'var(--dm-terracotta)' }}>
            See all <ArrowRight size={13} />
          </Link>
        </div>

        <Rail>
          {places.map(p => <PlaceCard key={p.id} place={p} />)}
        </Rail>
      </div>
    </section>
  )
}
