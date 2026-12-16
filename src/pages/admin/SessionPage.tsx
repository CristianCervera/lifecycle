import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { ArrowLeft, NotebookPen } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AppointmentRow } from '../../components/appointments/AppointmentRow';
import { isCallOpen, JoinCallButton } from '../../components/appointments/JoinCallButton';
import { Badge, Card } from '../../components/ui/Card';
import { SectionLoader } from '../../components/ui/Spinner';
import { useAdminAppointment, useSaveSessionNotes } from '../../hooks/queries';
import { useErrorMessage } from '../../hooks/useErrorMessage';
import { appointmentTime, peopleOf } from '../../lib/appointments';

const SAVE_AFTER_MS = 1200;

/**
 * Notepad of a session: the instructor keeps it open next to the video call and writes as
 * they talk. It saves by itself and is only visible to staff (shown on the chart's day).
 */
export function SessionPage() {
  const { id = '' } = useParams();
  const { t, i18n } = useTranslation();
  const errorMessage = useErrorMessage();
  const appointment = useAdminAppointment(id);
  const save = useSaveSessionNotes(id);
  const [text, setText] = useState<string | null>(null);
  const saved = useRef<string>('');
  const [savedAt, setSavedAt] = useState<Date | null>(null);

  // Load the saved notes once
  useEffect(() => {
    if (appointment.data && text === null) {
      saved.current = appointment.data.staffNotes ?? '';
      setText(saved.current);
    }
  }, [appointment.data, text]);

  const flush = () => {
    if (text === null || text.trim() === saved.current.trim() || save.isPending) return;
    const value = text;
    save.mutate(value, {
      onSuccess: () => {
        saved.current = value;
        setSavedAt(new Date());
      },
    });
  };

  // Autosave while typing
  useEffect(() => {
    if (text === null || text.trim() === saved.current.trim()) return;
    const timer = setTimeout(flush, SAVE_AFTER_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  // Warn before leaving with unsaved text
  useEffect(() => {
    const onLeave = (e: BeforeUnloadEvent) => {
      if (text !== null && text.trim() !== saved.current.trim()) e.preventDefault();
    };
    window.addEventListener('beforeunload', onLeave);
    return () => window.removeEventListener('beforeunload', onLeave);
  }, [text]);

  if (appointment.isLoading) return <SectionLoader />;
  if (!appointment.data) {
    return (
      <Card className="text-center">
        <p className="text-muted">{errorMessage(appointment.error) ?? t('errors.generic')}</p>
      </Card>
    );
  }
  const a = appointment.data;
  const live = isCallOpen(a);
  const dirty = text !== null && text.trim() !== saved.current.trim();
  const status = save.isError ? t('session.error') : save.isPending ? t('notes.saving') : dirty ? t('session.unsaved') : savedAt ? t('session.savedAt', { time: appointmentTime(savedAt.toISOString(), i18n.language) }) : '';

  return (
    <div className="flex flex-col gap-5">
      <Link to={`/admin/users/${a.user.id}`} className="-ml-2 inline-flex min-h-11 items-center gap-1.5 self-start rounded-full px-2 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> {t('session.backToUser', { name: peopleOf(a, t('common.and')) })}
      </Link>
      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="font-display text-2xl font-bold">{t('session.title')}</h1>
          {live && <Badge tone="accent">● {t('session.live')}</Badge>}
        </div>
        <AppointmentRow appointment={a} who={peopleOf(a, t('common.and'))} />
        <JoinCallButton appointment={a} className="self-start" />
      </Card>
      <Card className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="session-notes" className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-muted">
            <NotebookPen className="size-4 text-primary" aria-hidden="true" /> {t('session.notes')}
          </label>
          <span role="status" className={save.isError ? 'text-xs font-semibold text-accent' : 'text-xs text-muted'}>
            {status}
          </span>
        </div>
        <textarea
          id="session-notes"
          value={text ?? ''}
          onChange={(e) => setText(e.target.value)}
          onBlur={flush}
          maxLength={20_000}
          placeholder={t('session.placeholder')}
          className="min-h-[50dvh] w-full resize-y rounded-2xl border border-ink/10 bg-surface/60 p-4 text-base leading-relaxed focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15"
        />
        <p className="text-xs text-muted">{t('session.privacy')}</p>
      </Card>
    </div>
  );
}
