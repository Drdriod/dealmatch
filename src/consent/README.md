# DealMatch consent component

Copy this directory into a React 18+ project with TypeScript, CSS imports and a modern browser target. Use one instance per site origin. Set a distinct key in store.ts if multiple clients share an origin. Keep the banner, footer and permission checks on the same module instance.

    import { Consent, CookieSettings, usePermission } from './consent/Consent';
    import { allowed, subscribe } from './consent/store';

    <Consent policy="/cookies" summary="We use essential storage for sign-in."
      purposes={{functional: 'Remember your theme.', analytics: 'Count visits.'}} />
    <CookieSettings />

Render CookieSettings in the footer and on your policy page. Omit purposes that are unused. Add marketing only after naming the vendor and purpose in the policy and implementing a corresponding opt-in adapter. Set prompt={false} on routes where the prompt should be hidden. The settings listener stays available.

## Connect each integration

Use usePermission('functional') in components and allowed('analytics') immediately before each optional read, write or request. Dynamic imports must check again after loading. Never queue events before permission. Subscribe to changes to stop active trackers, cancel timers and remove the exact keys your integration owns on withdrawal. Preserve authentication and security state. A preference panel cannot block arbitrary scripts already included in a page. Audit tags, embeds, analytics endpoints, form storage, caches and third-party cookies for each project.

## Release checks

Update the policy URL, purposes, brand tokens and revision before adding a purpose or vendor. Keep the same revision for styling changes. Changes of revision reset permissions. The browser holds at most ten decisions for 180 days. Clearing site data clears history. No central identity or audit service is created. This is a browser preference record, not proof of a particular user's identity.

Test fresh load, accept, reject, selective choices, keyboard navigation, blocked storage, expiry, cross-tab withdrawal, mobile layout, GPC and DNT. Inspect network traffic before and after opt-in and withdrawal. Test with all optional integrations disabled too. Run node --experimental-strip-types --test src/consent/store.test.mjs on Node 22.13+.
