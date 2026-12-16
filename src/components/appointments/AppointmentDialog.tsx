import { useMemo, useState, type FormEvent } from 'react';
import { ExternalLink } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAdminAppointments, useAppointmentActions } from '../../hooks/queries';
import { useErrorMessage } from '../../hooks/useErrorMessage';
import { appointmentTime, browserTimeZone, localDate, peopleOf } from '../../lib/appointments';
import { todayIso } from '../../lib/dates';
import type { Appointment } from '../../lib/types';
import { MonthCalendar } from '../chart/MonthCalendar';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { SelectField, TextArea, TextField } from '../ui/Field';
import { useToast } from '../ui/Toast';

const pad = (n: number) => String(n).padStart(2, '0');
const DURATIONS = [30, 45, 60, 90, 120];

interface Props {
  open: boolean;
  onClose: () => void;
  userId: string;
  userName: string;
  /** Appointment being changed (otherwise a new one). */
  appointment?: Appointment | null;
}

/**
 * The instructor picks the day on a calendar (days with appointments are marked and that day's
 * busy hours are listed), the time and the duration.
 */
export function AppointmentDialog({ open, onClose, userId, userName, appointment }: Props) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const agenda = useAdminAppointments(open);
  const { create, update } = useAppointmentActions();
  const initial = appointment ? new Date(appointment.startsAt) : null;
  const [date, setDate] = useState(appointment ? localDate(appointment.startsAt) : todayIso());
  const [time, setTime] = useState(initial ? `${pad(initial.getHours())}:${pad(initial.getMinutes())}` : '18:00');
  const [duration, setDuration] = useState(String(appointment?.durationMinutes ?? 60));
  const [location, setLocation] = useState(appointment?.location ?? '');
  const [meetingUrl, setMeetingUrl] = useState(appointment?.meetingUrl ?? '');
  const linkError = meetingUrl.trim() && !/^https:\/\/\S+$/i.test(meetingUrl.trim()) ? t('appointments.linkInvalid') : null;
  // Once it has started, only the call link, place and note can change
  const started = !!appointment && new Date(appointment.startsAt) <= new Date();
  const [notes, setNotes] = useState(appointment?.notes ?? '');
  const [error, setError] = useState<unknown>(null);

  const others = useMemo(() => (agenda.data ?? []).filter((a) => a.id !== appointment?.id), [agenda.data, appointment?.id]);
  const busy = useMemo(() => new Set(others.map((a) => localDate(a.startsAt))), [others]);
  const sameDay = others.filter((a) => localDate(a.startsAt) === date);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (linkError) return;
    const [y, m, d] = date.split('-').map(Number);
    const [hh, mm] = time.split(':').map(Number);
    const startsAt = new Date(y!, m! - 1, d!, hh, mm);
    const data = {
      startsAt: startsAt.toISOString(),
      durationMinutes: Number(duration),
      timeZone: browserTimeZone(),
      location: location.trim() || null,
      meetingUrl: meetingUrl.trim() || null,
      notes: notes.trim() || null,
    };
    try {
      if (appointment && started) await update.mutateAsync({ id: appointment.id, data: { location: data.location, meetingUrl: data.meetingUrl, notes: data.notes } });
      else if (appointment) await update.mutateAsync({ id: appointment.id, data });
      else await create.mutateAsync({ userId, data });
      toast(appointment ? t('appointments.updated') : t('appointments.created'));
      onClose();
    } catch (err) {
      setError(err);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={appointment ? t('appointments.editTitle') : t('appointments.newTitle')}
      description={t('appointments.dialogText', { name: userName })}
    >
      <form onSubmit={submit} className="flex flex-col gap-4">
        {!started && <MonthCalendar value={date} onSelect={setDate} min={todayIso()} busy={busy} />}
        <div hidden={started} className="rounded-2xl bg-ink/[0.04] p-3 text-sm dark:bg-white/[0.05]" aria-live="polite">
          {sameDay.length === 0 ? (
            <p className="text-muted">{t('appointments.freeDay')}</p>
          ) : (
            <>
              <p className="mb-1 font-semibold">{t('appointments.busyThatDay')}</p>
              <ul className="flex flex-col gap-0.5">
                {sameDay.map((a) => (
                  <li key={a.id}>
                    {appointmentTime(a.startsAt, i18n.language)}–{appointmentTime(a.endsAt, i18n.language)} · {peopleOf(a, t('common.and'))}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3" hidden={started}>
          <TextField label={t('appointments.time')} type="time" required value={time} onChange={(e) => setTime(e.target.value)} step={300} />
          <SelectField
            label={t('appointments.duration')}
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            options={DURATIONS.map((m) => ({ value: String(m), label: t('appointments.minutes', { count: m }) }))}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <TextField
            label={t('appointments.meetingUrl')}
            type="url"
            inputMode="url"
            placeholder="https://meet.google.com/abc-defg-hij"
            maxLength={500}
            value={meetingUrl}
            onChange={(e) => setMeetingUrl(e.target.value)}
            error={linkError}
            hint={t('appointments.meetingUrlHint')}
          />
          <a
            href="https://meet.google.com/new"
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-primary underline-offset-4 hover:underline"
          >
            {t('appointments.createMeet')} <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
        </div>
        <TextField label={t('appointments.location')} placeholder={t('appointments.locationPlaceholder')} maxLength={200} value={location} onChange={(e) => setLocation(e.target.value)} />
        <TextArea label={t('appointments.notes')} maxLength={1000} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        {error ? (
          <p role="alert" className="rounded-2xl bg-accent-soft px-4 py-3 text-sm font-semibold text-accent">
            {errorMessage(error)}
          </p>
        ) : null}
        <p className="text-xs text-muted">{t('appointments.remindersNote')}</p>
        <Button type="submit" size="lg" block loading={create.isPending || update.isPending}>
          {appointment ? t('appointments.save') : t('appointments.schedule')}
        </Button>
      </form>
    </Dialog>
  );
}
