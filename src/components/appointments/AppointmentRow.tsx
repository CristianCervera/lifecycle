import { CalendarClock, MapPin } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { appointmentDay, appointmentTime, daysUntil } from '../../lib/appointments';
import type { Appointment } from '../../lib/types';

/** Date block + time, place and who; actions on the right. */
export function AppointmentRow({ appointment: a, who, actions }: { appointment: Appointment; who?: ReactNode; actions?: ReactNode }) {
  const { t, i18n } = useTranslation();
  const start = new Date(a.startsAt);
  const days = daysUntil(a.startsAt);
  const when = days === 0 ? t('common.today') : days === 1 ? t('appointments.tomorrow') : appointmentDay(a.startsAt, i18n.language);
  return (
    <div className="flex items-center gap-3">
      <div className="glass-tint flex size-14 shrink-0 flex-col items-center justify-center rounded-2xl leading-none" aria-hidden="true">
        <span className="text-[10px] font-bold uppercase">{new Intl.DateTimeFormat(i18n.language, { month: 'short' }).format(start)}</span>
        <span className="font-display text-xl font-bold">{start.getDate()}</span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-semibold first-letter:uppercase">
          {when} · {appointmentTime(a.startsAt, i18n.language)}
        </p>
        {who && <p className="truncate text-sm">{who}</p>}
        <p className="flex flex-wrap items-center gap-x-3 text-xs text-muted">
          <span className="inline-flex items-center gap-1">
            <CalendarClock className="size-3.5" aria-hidden="true" /> {t('appointments.minutes', { count: a.durationMinutes })}
          </span>
          {a.location && (
            <span className="inline-flex min-w-0 items-center gap-1">
              <MapPin className="size-3.5 shrink-0" aria-hidden="true" /> <span className="truncate">{a.location}</span>
            </span>
          )}
        </p>
      </div>
      {actions}
    </div>
  );
}
