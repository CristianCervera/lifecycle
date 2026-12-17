/**
 * Identity of the person or entity responsible for Lifecycle (GDPR art. 13, LSSI art. 10).
 * Set these at build time (Render → static site → Environment):
 *   VITE_LEGAL_OWNER, VITE_LEGAL_TAX_ID, VITE_LEGAL_ADDRESS, VITE_LEGAL_EMAIL
 */
const env = import.meta.env as Record<string, string | undefined>;

export const LEGAL_VERSION = '2026-12-17';

export const owner = {
  name: env.VITE_LEGAL_OWNER?.trim() || null,
  taxId: env.VITE_LEGAL_TAX_ID?.trim() || null,
  address: env.VITE_LEGAL_ADDRESS?.trim() || null,
  email: env.VITE_LEGAL_EMAIL?.trim() || null,
};
