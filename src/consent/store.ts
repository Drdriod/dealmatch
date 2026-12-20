// Per-origin consent. Bump the revision when purposes or vendors change.
export const groups = ['functional', 'analytics', 'marketing'] as const;
export type Group = typeof groups[number];
export type Choices = Record<Group, boolean>;
type Entry = { at: number; revision: string; choices: Choices };
export const denied: Choices = { functional: false, analytics: false, marketing: false };
export const key = 'dm:privacy:1';
const revision = '2026-12-20.1';
const lifetime = 180 * 86400000;
const event = 'dm:consent-change';
let temporary: Entry[] | undefined;

export function constrained() {
  if (typeof navigator === 'undefined') return true;
  return navigator.doNotTrack === '1' || !!(navigator as Navigator & {globalPrivacyControl?: boolean}).globalPrivacyControl;
}

export function historyForSite(): Entry[] {
  if (typeof window === 'undefined') return [];
  try {
    const list = temporary ?? JSON.parse(window.localStorage.getItem(key) || '[]');
    if (!Array.isArray(list)) return [];
    const now = Date.now();
    // Never recover a previous grant when the latest choice is invalid.
    if (!list.every(e => e?.revision === revision && Number.isSafeInteger(e.at) &&
      e.at <= now && groups.every(g => typeof e.choices?.[g] === 'boolean'))) return [];
    return list.filter(e => now - e.at < lifetime).slice(0, 10);
  } catch { return []; }
}

export function allowed(group: Group): boolean {
  return (group === 'functional' || !constrained()) &&
    historyForSite()[0]?.choices[group] === true;
}

export function record(choices: Choices) {
  const safe = constrained() ? { ...denied, functional: choices.functional } : { ...choices };
  const list = [{ revision, at: Date.now(), choices: safe }, ...historyForSite()].slice(0,10);
  try {
    window.localStorage.setItem(key, JSON.stringify(list));
    temporary = undefined;
  } catch {
    temporary = list;
    try { window.localStorage.removeItem(key); } catch { /* storage blocked */ }
  }
  window.dispatchEvent(new Event(event));
  return !temporary;
}

export function subscribe(fn: () => void) {
  function sync(e: StorageEvent) {
    if (e.key === key || e.key === null) {
      temporary = undefined;
      fn();
    }
  }
  window.addEventListener('storage', sync);
  window.addEventListener(event, fn);
  window.addEventListener('pageshow', fn);
  return () => {
    window.removeEventListener('storage', sync);
    window.removeEventListener(event, fn);
    window.removeEventListener('pageshow', fn);
  };
}

export function expire() {
  try {
    const list = historyForSite();
    if (temporary) temporary = list;
    else if (!list.length && window.localStorage.getItem(key) !== null) window.localStorage.removeItem(key);
    else if (list.length && JSON.stringify(list) !== window.localStorage.getItem(key)) {
      window.localStorage.setItem(key, JSON.stringify(list));
    }
  } catch { /* storage blocked */ }
}
