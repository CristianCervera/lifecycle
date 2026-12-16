import { useState } from 'react';
import { CalendarPlus, Link2, Pencil, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAdminUserAppointments, useAppointmentActions } from '../../hooks/queries';
import { useErrorMessage } from '../../hooks/useErrorMessage';
import type { Appointment } from '../../lib/types';
import { Button } from '../ui/Button';
import { Card, SectionTitle } from '../ui/Card';
import { useToast } from '../ui/Toast';
import { AppointmentDialog } from './AppointmentDialog';
import { AppointmentRow } from './AppointmentRow';
import { JoinCallButton } from './JoinCallButton';

/** Appointments with one user, from their page: schedule, change or cancel. */
export function UserAppointmentsCard({ userId, userName }: { userId: string; userName: string }) {
  const { t } = useTranslation();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const list = useAdminUserAppointments(userId);
  const { cancel } = useAppointmentActions();
  const [editing, setEditing] = useState<Appointment | null | undefined>(undefined);
  const upcoming = (list.data ?? []).filter((a) => new Date(a.endsAt) > new Date());

  const onCancel = (a: Appointment) => {
    if (!window.confirm(t('appointments.cancelConfirm'))) return;
    cancel.mutate(a.id, { onSuccess: () => toast(t('appointments.cancelled')), onError: (err) => toast(errorMessage(err)!, 'error') });
  };

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SectionTitle>{t('appointments.title')}</SectionTitle>
        <Button size="sm" onClick={() => setEditing(null)}>
          <CalendarPlus className="size-4" /> {t('appointments.scheduleCta')}
        </Button>
      </div>
      {upcoming.length === 0 ? (
        <p className="text-sm text-muted">{t('appointments.none', { name: userName })}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {upcoming.map((a) => (
            <li key={a.id} className="flex flex-col gap-2">
              <AppointmentRow
                appointment={a}
                actions={
                  <div className="flex shrink-0 gap-1">
                    <button type="button" onClick={() => setEditing(a)} aria-label={t('appointments.edit')} className="grid size-11 place-items-center rounded-full text-muted hover:bg-ink/5 hover:text-ink">
                      <Pencil className="size-4" />
                    </button>
                    <button type="button" onClick={() => onCancel(a)} aria-label={t('appointments.cancel')} className="grid size-11 place-items-center rounded-full text-muted hover:bg-accent-soft hover:text-accent">
                      <X className="size-4" />
                    </button>
                  </div>
                }
              />
              {a.meetingUrl ? (
                <JoinCallButton appointment={a} className="self-start" />
              ) : (
                <button type="button" onClick={() => setEditing(a)} className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-primary hover:underline">
                  <Link2 className="size-4" aria-hidden="true" /> {t('appointments.addLink')}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {editing !== undefined && <AppointmentDialog open onClose={() => setEditing(undefined)} userId={userId} userName={userName} appointment={editing} />}
    </Card>
  );
}
