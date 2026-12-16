import type { Appointment } from './types';

const localeTag = (lng: string) => (lng.startsWith('es') ? 'es-ES' : 'en-GB');

/** «martes, 22 de diciembre» */
export const appointmentDay = (iso: string, lng: string) =>
  new Intl.DateTimeFormat(localeTag(lng), { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(iso));

/** «18:00» */
export const appointmentTime = (iso: string, lng: string) =>
  new Intl.DateTimeFormat(localeTag(lng), { hour: '2-digit', minute: '2-digit' }).format(new Date(iso));

/** Local date (YYYY-MM-DD) of an instant, in the browser's time zone. */
export const localDate = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const browserTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Madrid';

/** Names of the people of an appointment («Lucía y Marcos»). */
export function peopleOf(a: Appointment, and: string) {
  const names = a.user.members.map((m) => `${m.firstName} ${m.lastName}`.trim());
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} ${and} ${names.at(-1)}` : (names[0] ?? '');
}

/** Whole days until the appointment (0 = today, 1 = tomorrow). */
export function daysUntil(iso: string, now = new Date()) {
  const a = new Date(iso);
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const day = new Date(a.getFullYear(), a.getMonth(), a.getDate()).getTime();
  return Math.round((day - start) / 86_400_000);
}
