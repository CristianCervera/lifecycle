import { useMemo } from 'react';
import { Link } from 'react-router';
import { CalendarX2, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AppointmentRow } from '../../components/appointments/AppointmentRow';
import { CalendarConnect } from '../../components/appointments/CalendarConnect';
import { JoinCallButton } from '../../components/appointments/JoinCallButton';
import { Card, SectionTitle } from '../../components/ui/Card';
import { SectionLoader } from '../../components/ui/Spinner';
import { useAdminAppointments } from '../../hooks/queries';
import { appointmentDay, localDate, peopleOf } from '../../lib/appointments';
import type { Appointment } from '../../lib/types';

/** The instructor's agenda: upcoming appointments by day and the link to the phone's calendar. */
export function AgendaPage() {
  const { t, i18n } = useTranslation();
  const agenda = useAdminAppointments();
  const byDay = useMemo(() => {
    const groups = new Map<string, Appointment[]>();
    for (const a of agenda.data ?? []) {
      if (new Date(a.endsAt) < new Date()) continue;
      const key = localDate(a.startsAt);
      groups.set(key, [...(groups.get(key) ?? []), a]);
    }
    return [...groups.entries()];
  }, [agenda.data]);

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{t('agenda.title')}</h1>
        <p className="mt-1 text-muted">{t('agenda.subtitle')}</p>
      </header>
      <div className="grid gap-6 xl:grid-cols-[1fr_380px] xl:items-start">
        <section className="flex flex-col gap-4">
          {agenda.isLoading ? (
            <SectionLoader />
          ) : byDay.length === 0 ? (
            <Card className="flex flex-col items-center gap-3 py-12 text-center">
              <CalendarX2 className="size-10 text-primary" aria-hidden="true" />
              <p className="max-w-sm text-muted">{t('agenda.empty')}</p>
            </Card>
          ) : (
            byDay.map(([day, items]) => (
              <Card key={day} className="flex flex-col gap-3">
                <SectionTitle className="first-letter:uppercase">{appointmentDay(items[0]!.startsAt, i18n.language)}</SectionTitle>
                <ul className="flex flex-col gap-2">
                  {items.map((a) => (
                    <li key={a.id} className="flex flex-col gap-1">
                      <Link to={`/admin/users/${a.user.id}`} className="-mx-2 block rounded-2xl p-2 transition hover:bg-ink/[0.04]">
                        <AppointmentRow appointment={a} who={peopleOf(a, t('common.and'))} actions={<ChevronRight className="size-5 shrink-0 text-muted" aria-hidden="true" />} />
                      </Link>
                      <JoinCallButton appointment={a} sessionPath={`/admin/appointments/${a.id}`} className="ml-16 self-start" />
                    </li>
                  ))}
                </ul>
              </Card>
            ))
          )}
        </section>
        <CalendarConnect />
      </div>
    </div>
  );
}
