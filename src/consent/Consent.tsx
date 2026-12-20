'use client';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { allowed, constrained, denied, expire, groups, historyForSite, record, subscribe } from './store';
import type { Choices, Group } from './store';
import './consent.css';

const openEvent = 'dm:privacy-settings';
const names = { functional: 'Functional', analytics: 'Analytics', marketing: 'Marketing' };
type Props = {
  purposes: Partial<Record<Group, string>>;
  policy: string;
  summary: string;
  prompt?: boolean;
};

export function usePermission(group: Group) {
  return useSyncExternalStore(subscribe, () => allowed(group), () => false);
}

export function CookieSettings({ className }: { className?: string }) {
  return <button type="button" className={className} aria-haspopup="dialog"
    onClick={() => window.dispatchEvent(new Event(openEvent))}>Cookie settings</button>;
}

export function Consent({ purposes, policy, summary, prompt = true }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Choices>(denied);
  const [message, setMessage] = useState('');
  const [limited, setLimited] = useState(false);
  const active = (g: Group) => !!purposes[g] && (g === 'functional' || !limited);

  useEffect(() => {
    function refresh() {
      expire();
      setPending(!historyForSite().length);
      setLimited(constrained());
      setDraft({ functional: allowed('functional'), analytics: allowed('analytics'), marketing: allowed('marketing') });
    }
    function open() {
      refresh();
      setEditing(true);
      dialog.current?.showModal();
    }
    refresh();
    window.addEventListener(openEvent, open);
    const off = subscribe(refresh);
    const timer = window.setInterval(() => {
      if (!historyForSite().length) refresh();
    }, 60000);
    return () => { window.removeEventListener(openEvent, open); off(); clearInterval(timer); };
  }, []);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(''), 4600);
    return () => clearTimeout(timer);
  }, [message]);

  function save(value: boolean | Choices) {
    const next = { ...denied };
    for (const g of groups) next[g] = active(g) && (typeof value === 'boolean' ? value : value[g]);
    const persisted = record(next);
    dialog.current?.close();
    setMessage(persisted ? 'Privacy choices saved. Change them in Cookie settings.' : 'Storage unavailable. Your choice applies until you reload.');
  }

  const actions = <div className="dmc-actions">
    <button type="button" onClick={() => save(false)}>Reject all</button>
    {groups.some(active) && <button type="button" onClick={() => save(true)}>Accept all</button>}
  </div>;
  const link = <a href={policy} target="_blank" rel="noopener noreferrer">Cookie Policy</a>;
  return <>
    {pending && prompt && !editing && <aside className="dmc dmc-banner" aria-label="Cookie choices">
      <h2>Cookies &amp; privacy</h2>
      <p>{summary} Optional features stay off until you choose. {link}</p>
      {limited && <p>Your browser privacy signal blocks analytics and marketing.</p>}
      {actions}
      <button type="button" className="dmc-link" aria-haspopup="dialog"
        onClick={() => window.dispatchEvent(new Event(openEvent))}>Manage preferences</button>
    </aside>}
    <dialog ref={dialog} className="dmc dmc-dialog" aria-labelledby="dmc-title"
      data-lenis-prevent="" onClose={() => setEditing(false)}>
      <div className="dmc-head"><h2 id="dmc-title">Cookie settings</h2>
        <button type="button" aria-label="Close settings" onClick={() => dialog.current?.close()}>×</button>
      </div>
      <p>Choose what this site may use in this browser. You can withdraw permission here at any time. {link}</p>
      <div className="dmc-row"><strong>Essential · Always on</strong><p>Security, sign-in and remembering your privacy choices.</p></div>
      {groups.map(g => <label className="dmc-row" key={g}>
        <span><strong>{names[g]}</strong><span>{!purposes[g] ? 'Not used on this site.' :
          !active(g) ? 'Off because of your browser privacy signal.' : purposes[g]}</span></span>
        <input type="checkbox" aria-label={names[g]} disabled={!active(g)}
          checked={active(g) && draft[g]} onChange={e => setDraft({ ...draft, [g]: e.target.checked })}/>
      </label>)}
      <details><summary>Choice history on this device</summary>
        {editing && (historyForSite().length ? historyForSite().map((e,i) =>
          <p key={i}>{new Date(e.at).toLocaleString()} · {groups.filter(g => e.choices[g]).map(g => names[g]).join(', ') || 'Essential only'}</p>
        ) : <p>No choices saved yet.</p>)}
      </details>
      <button type="button" className="dmc-save" onClick={() => save(draft)}>Save preferences</button>
      {actions}
    </dialog>
    <div role="status" className={message ? 'dmc dmc-toast' : undefined}>{message}</div>
  </>;
}
