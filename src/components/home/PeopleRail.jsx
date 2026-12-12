import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import Rail from './Rail'
import PersonCard from '@/components/cards/PersonCard'
import { fetchPeopleNearYou } from '@/lib/homeFeed'

export default function PeopleRail() {
  const [people, setPeople] = useState(null) // null = loading

  useEffect(() => { fetchPeopleNearYou(8).then(setPeople) }, [])

  // No verified people yet: hide the section instead of showing an empty state.
  // Show nothing until the answer is in, and nothing if there is none. Rendering a loading
  // skeleton first made the whole section flash and then vanish while the platform has no listings.
  if (people === null || people.length === 0) return null

  return (
    <section className="py-10 px-6" style={{ backgroundColor: 'white' }}>
      <div className="max-w-6xl mx-auto">
        <div className="flex items-end justify-between mb-5">
          <div>
            <h2 className="font-display text-3xl" style={{ color: 'var(--dm-deep)' }}>People near you</h2>
            <p className="text-sm mt-0.5" style={{ color: 'var(--dm-warm)' }}>Skilled people ready to help.</p>
          </div>
          <Link to="/providers" className="hidden sm:flex items-center gap-1 text-sm font-semibold flex-shrink-0" style={{ color: 'var(--dm-terracotta)' }}>
            See all <ArrowRight size={13} />
          </Link>
        </div>

        <Rail>
          {people.map(p => <PersonCard key={p.id} person={p} />)}
        </Rail>
      </div>
    </section>
  )
}
