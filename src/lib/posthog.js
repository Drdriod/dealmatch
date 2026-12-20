import { allowed } from '../consent/store.ts'

// Do not initialise a new vendor or replay events collected before permission.
function withAnalytics(action) {
  if (!allowed('analytics')) return
  import('posthog-js').then(({ default: sdk }) => {
    if (allowed('analytics')) action(sdk)
  }).catch(() => {})
}

// ─── User identification ───────────────────────────────────
export const identifyUser = (userId, properties = {}) => {
  withAnalytics(sdk => sdk.identify(userId, properties))
}

export const resetUser = () => {
  withAnalytics(sdk => sdk.reset())
}

// ─── Event tracking ────────────────────────────────────────
export const track = (event, properties = {}) => {
  withAnalytics(sdk => sdk.capture(event, properties))
}

// ─── Predefined events ─────────────────────────────────────
export const analytics = {
  signedUp:            (role)               => track('user_signed_up',           { role }),
  signedIn:            ()                   => track('user_signed_in'),
  onboardingStart:     ()                   => track('onboarding_started'),
  onboardingDone:      (profile)            => track('onboarding_completed',      profile),
  propertyViewed:      (propertyId)         => track('property_viewed',           { property_id: propertyId }),
  propertyLiked:       (propertyId, score)  => track('property_liked',            { property_id: propertyId, match_score: score }),
  propertyPassed:      (propertyId)         => track('property_passed',           { property_id: propertyId }),
  propertySuperLiked:  (propertyId)         => track('property_super_liked',      { property_id: propertyId }),
  matchViewed:         (propertyId, score)  => track('match_viewed',              { property_id: propertyId, match_score: score }),
  matchContacted:      (propertyId)         => track('match_contacted',           { property_id: propertyId }),
  professionalViewed:  (type, id)           => track('professional_viewed',       { type, professional_id: id }),
  professionalContacted:(type, id)          => track('professional_contacted',    { type, professional_id: id }),
  subscriptionStarted: (type, plan)         => track('subscription_started',      { professional_type: type, plan }),
  subscriptionCompleted:(type, plan, amount)=> track('subscription_completed',    { professional_type: type, plan, amount }),
  propertyListed:      (propertyId, type)   => track('property_listed',           { property_id: propertyId, type }),
  searchPerformed:     (filters)            => track('search_performed',          filters),
}
