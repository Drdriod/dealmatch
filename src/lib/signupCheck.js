// Sign-up form lookups (is this phone, username or device already used?).
//
// These used to be database functions that anyone could call without signing in, straight from
// the browser or from a script. One of them returned another person's email address and another
// told a caller whether any email was registered. Now the browser asks the server, the server
// rate-limits the caller, calls the database with the service role, and returns only the yes or
// no the form needs. Never an email, never an account detail.
//
// Pure functions, no I/O, so they are easy to test. Used by api/platform.js (resource signup-check).

const USERNAME_RE = /^[a-z0-9_]{3,20}$/
const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,255}$/

const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

/** Turn a request body into the database call to make, or an error message for the caller. */
export function parseSignupCheck(body) {
  const b = body && typeof body === 'object' ? body : {}
  switch (b.kind) {
    case 'phone': {
      const phone = str(b.phone, 40).replace(/\D/g, '')
      if (phone.length < 10 || phone.length > 15) return { error: 'Enter a valid phone number' }
      return { kind: 'phone', rpc: 'check_phone_exists', args: { p_phone: phone } }
    }
    case 'username': {
      const username = str(b.username, 40).toLowerCase()
      if (!USERNAME_RE.test(username)) return { error: 'Username: 3 to 20 characters, letters, numbers and _ only' }
      return { kind: 'username', rpc: 'check_username_exists', args: { p_username: username } }
    }
    case 'device': {
      const fingerprint = str(b.fingerprint, 200)
      if (!fingerprint) return { error: 'Missing device check' }
      return { kind: 'device', rpc: 'check_device_exists', args: { p_fingerprint: fingerprint } }
    }
    case 'conflicts': {
      const email = str(b.email, 254).toLowerCase()
      if (!EMAIL_RE.test(email)) return { error: 'Enter a valid email address' }
      const phone = str(b.phone, 40).replace(/\D/g, '')
      const username = str(b.username, 40).toLowerCase()
      return {
        kind: 'conflicts',
        rpc: 'check_signup_conflicts',
        args: { p_email: email, p_phone: phone || null, p_username: USERNAME_RE.test(username) ? username : null },
      }
    }
    default:
      return { error: 'Unknown check' }
  }
}

/** Reduce the database answer to the safe fields only. */
export function shapeSignupResult(kind, data) {
  if (kind === 'phone' || kind === 'username') return { taken: data === true }
  if (kind === 'device') {
    const row = Array.isArray(data) ? data[0] : null
    return { exists: Number(row?.exists_count) > 0 }
  }
  if (kind === 'conflicts') {
    // email_taken is deliberately dropped: showing it would let anyone test whether an email is registered.
    return { phone_taken: data?.phone_taken === true, username_taken: data?.username_taken === true }
  }
  return {}
}
