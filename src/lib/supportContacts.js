import { DEALMATCH_WHATSAPP } from '@/lib/contact';

// Vercel env can override both. Digits only for WhatsApp, in international format.
// The defaults are the same public contacts already listed on /privacy and /terms, so /contact
// is never a dead end when the env values are missing.
export const SUPPORT_WHATSAPP = import.meta.env.VITE_SUPPORT_WHATSAPP || DEALMATCH_WHATSAPP;
export const SUPPORT_EMAIL = import.meta.env.VITE_SUPPORT_EMAIL || 'info@dealmatch.com.ng';

export function whatsappLink(text = 'Hello DealMatch support') {
  if (!SUPPORT_WHATSAPP) return '';
  return `https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(text)}`;
}
