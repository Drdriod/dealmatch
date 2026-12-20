// Server-side repository for the sign-up form lookups (api/platform.js, resource signup-check).
// Takes a service-role Supabase client. Only the four functions below may be called, so the
// request can never choose an arbitrary database function.
const ALLOWED = new Set(['check_phone_exists', 'check_username_exists', 'check_device_exists', 'check_signup_conflicts'])

export function runSignupLookup(svc, rpc, args) {
  if (!ALLOWED.has(rpc)) return Promise.resolve({ data: null, error: new Error('Unknown lookup') })
  return svc.rpc(rpc, args)
}
