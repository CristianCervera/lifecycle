import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns';
import { enUS, es } from 'date-fns/locale';

export const toIso = (d: Date) => format(d, 'yyyy-MM-dd');
export const todayIso = () => toIso(new Date());
export const shiftIso = (iso: string, days: number) => toIso(addDays(parseISO(iso), days));
export const daysBetween = (a: string, b: string) => differenceInCalendarDays(parseISO(a), parseISO(b));

const locales = { en: enUS, es };
export const dateLocale = (lng: string) => (lng.startsWith('es') ? locales.es : locales.en);

export function formatDate(iso: string, pattern: string, lng: string) {
  return format(parseISO(iso), pattern, { locale: dateLocale(lng) });
}
