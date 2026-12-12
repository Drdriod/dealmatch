// Repository (structural pattern) for the sign-up form's uniqueness checks (AuthPage).
//
// These go through the server (api/platform.js, resource signup-check), which rate-limits the
// caller and returns only yes or no. The database functions behind them are no longer callable
// from the browser. Each function keeps the shape the page already expects, so AuthPage is
// unchanged. A failed check returns an error and the form carries on; the database still
// refuses a duplicate at sign-up.
const base = () => import.meta.env.VITE_APP_URL || ''

async function ask(body) {
  try {
    const res = await fetch(`${base()}/api/platform?resource=signup-check`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (!res.ok) return { data: null, error: new Error(`signup-check ${res.status}`) }
    return { data: await res.json(), error: null }
  } catch (error) {
    return { data: null, error }
  }
}

export async function checkPhoneExists(phone) {
  const { data, error } = await ask({ kind: 'phone', phone })
  return { data: data ? data.taken === true : null, error }
}

export async function checkUsernameExists(username) {
  const { data, error } = await ask({ kind: 'username', username })
  return { data: data ? data.taken === true : null, error }
}

// One account per device. Returns rows shaped { exists_count }.
export async function checkDeviceExists(fingerprint) {
  const { data, error } = await ask({ kind: 'device', fingerprint })
  return { data: data ? [{ exists_count: data.exists ? 1 : 0 }] : null, error }
}

// Phone and username conflicts in one call. The email is sent so the server can run the same
// check as before, but the answer never says whether an email is registered.
export async function checkSignupConflicts({ email, phone, username }) {
  const { data, error } = await ask({ kind: 'conflicts', email, phone, username })
  return { data: data ? { ...data, email_taken: false, any_conflict: data.phone_taken || data.username_taken } : null, error }
}
