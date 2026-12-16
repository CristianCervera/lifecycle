import { Video } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../lib/cn';
import type { Appointment } from '../../lib/types';

const EARLY_MS = 15 * 60_000;

/** The call is «on» from 15 minutes before the start until the end. */
export const isCallOpen = (a: Pick<Appointment, 'startsAt' | 'endsAt'>, now = Date.now()) =>
  now >= new Date(a.startsAt).getTime() - EARLY_MS && now < new Date(a.endsAt).getTime();

/** Opens the appointment's video call link (Google Meet…) in a new tab; highlighted when it is time. */
export function JoinCallButton({ appointment, className }: { appointment: Appointment; className?: string }) {
  const { t } = useTranslation();
  if (!appointment.meetingUrl) return null;
  const open = isCallOpen(appointment);
  return (
    <a
      href={appointment.meetingUrl}
      target="_blank"
      rel="noreferrer noopener"
      className={cn(
        'inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold',
        open ? 'glass-tint animate-[pulse_2.4s_ease-in-out_infinite]' : 'glass-clear text-primary',
        className,
      )}
    >
      <Video className="size-4" aria-hidden="true" /> {open ? t('appointments.joinNow') : t('appointments.callLink')}
    </a>
  );
}
