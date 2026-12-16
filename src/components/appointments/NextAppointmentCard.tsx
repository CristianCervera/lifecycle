import { useState } from 'react';
import { CalendarHeart, CalendarPlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAppointments } from '../../hooks/queries';
import { useErrorMessage } from '../../hooks/useErrorMessage';
import { api } from '../../lib/api';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { useToast } from '../ui/Toast';
import { AppointmentRow } from './AppointmentRow';
import { JoinCallButton } from './JoinCallButton';

/** Home module: the user's next appointment with their instructor. */
export function NextAppointmentCard() {
  const { t } = useTranslation();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const appointments = useAppointments();
  const [saving, setSaving] = useState(false);
  const next = appointments.data?.[0];
  if (!next) return null;
  const instructor = next.instructor ? `${next.instructor.firstName} ${next.instructor.lastName}`.trim() : null;
  const more = (appointments.data?.length ?? 1) - 1;

  const addToCalendar = async () => {
    setSaving(true);
    try {
      const url = URL.createObjectURL(await api.ics(`/appointments/${next.id}/ics`));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'cita-lifecycle.ics';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      toast(errorMessage(err)!, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="flex flex-col gap-4" aria-labelledby="next-appointment">
      <div className="flex items-center gap-2">
        <CalendarHeart className="size-5 text-primary" aria-hidden="true" />
        <h2 id="next-appointment" className="text-xs font-bold uppercase tracking-[0.14em] text-muted">
          {t('appointments.next')}
        </h2>
      </div>
      <AppointmentRow appointment={next} who={instructor && t('appointments.withInstructor', { name: instructor })} />
      <JoinCallButton appointment={next} className="self-start" />
      {next.notes && <p className="rounded-2xl bg-ink/[0.04] p-3 text-sm dark:bg-white/[0.05]">{next.notes}</p>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="secondary" size="sm" loading={saving} onClick={() => void addToCalendar()}>
          <CalendarPlus className="size-4" /> {t('appointments.addToCalendar')}
        </Button>
        {more > 0 && <span className="text-xs text-muted">{t('appointments.more', { count: more })}</span>}
      </div>
    </Card>
  );
}
