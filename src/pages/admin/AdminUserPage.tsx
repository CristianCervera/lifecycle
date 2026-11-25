import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, Ban, CheckCircle2, Mail, Send, Trash2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CycleCard } from '../../components/chart/CycleCard';
import { StampLegend } from '../../components/chart/Stamp';
import { StatsGrid } from '../../components/chart/StatsGrid';
import { FeedbackList } from '../../components/FeedbackList';
import { InvitationLink } from '../../components/InvitationLink';
import { Button } from '../../components/ui/Button';
import { Avatar, Badge, Card, SectionTitle } from '../../components/ui/Card';
import { SectionLoader } from '../../components/ui/Spinner';
import { useToast } from '../../components/ui/Toast';
import { useAdminUser, useAdminUserActions, useAdminUserCycles, useAdminUserFeedback } from '../../hooks/queries';
import { useErrorMessage } from '../../hooks/useErrorMessage';
import { formatDate } from '../../lib/dates';

export function AdminUserPage() {
  const { id = '' } = useParams();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const user = useAdminUser(id);
  const cycles = useAdminUserCycles(id);
  const feedback = useAdminUserFeedback(id);
  const actions = useAdminUserActions(id);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null);

  const commentedDates = useMemo(() => new Set((feedback.data ?? []).flatMap((f) => (f.date ? [f.date] : []))), [feedback.data]);
  const selectedDay = useMemo(
    () => cycles.data?.cycles.flatMap((c) => c.days).find((d) => d.date === selectedDate),
    [cycles.data, selectedDate],
  );

  if (user.isLoading) return <SectionLoader />;
  if (!user.data) {
    return (
      <Card className="text-center">
        <p className="mb-4 text-muted">{errorMessage(user.error)}</p>
        <Link to="/admin" className="font-semibold text-primary">
          {t('common.back')}
        </Link>
      </Card>
    );
  }

  const u = user.data;
  const fullName = `${u.firstName} ${u.lastName}`.trim();
  const onError = (err: unknown) => toast(errorMessage(err)!, 'error');

  const sendFeedback = (e: FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    actions.sendFeedback.mutate(
      { body: message.trim(), date: selectedDate },
      {
        onSuccess: () => {
          setMessage('');
          setSelectedDate(null);
          toast(t('admin.feedbackSent'));
        },
        onError,
      },
    );
  };

  const onDelete = () => {
    if (!window.confirm(t('admin.deleteConfirm', { name: fullName }))) return;
    actions.remove.mutate(undefined, {
      onSuccess: () => {
        toast(t('admin.userDeleted'));
        navigate('/admin');
      },
      onError,
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <Link to="/admin" className="-ml-2 inline-flex min-h-11 items-center gap-1.5 self-start rounded-full px-2 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> {t('common.back')}
      </Link>

      <Card className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <Avatar name={fullName} className="size-16 rounded-3xl text-xl" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-3xl font-bold">{fullName}</h1>
            <Badge tone={u.status === 'ACTIVE' ? 'success' : u.status === 'PENDING' ? 'primary' : 'neutral'}>{t(`admin.status.${u.status}`)}</Badge>
          </div>
          <p className="text-muted">{u.email}</p>
          <p className="text-xs text-muted">{t('admin.memberSince', { date: formatDate(u.createdAt.slice(0, 10), 'PP', i18n.language) })}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {u.status === 'PENDING' && (
            <Button variant="soft" size="sm" loading={actions.resend.isPending} onClick={() =>
                actions.resend.mutate(undefined, {
                  onSuccess: (res) => {
                    if (!res.emailSent && res.invitationUrl) setFallbackUrl(res.invitationUrl);
                    else toast(t('admin.resent'));
                  },
                  onError,
                })
              }>
              <Mail className="size-4" /> {t('admin.resend')}
            </Button>
          )}
          {u.status !== 'PENDING' && (
            <Button
              variant="secondary"
              size="sm"
              loading={actions.update.isPending}
              onClick={() =>
                actions.update.mutate({ status: u.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE' }, { onSuccess: () => toast(t('admin.userUpdated')), onError })
              }
            >
              {u.status === 'ACTIVE' ? <Ban className="size-4" /> : <CheckCircle2 className="size-4" />}
              {u.status === 'ACTIVE' ? t('admin.disable') : t('admin.enable')}
            </Button>
          )}
          <Button variant="danger" size="sm" onClick={onDelete} loading={actions.remove.isPending}>
            <Trash2 className="size-4" /> {t('admin.deleteUser')}
          </Button>
        </div>
      </Card>

      {u.status === 'PENDING' && <p className="rounded-2xl bg-primary-soft p-4 text-sm font-semibold text-primary">{t('admin.pendingBanner')}</p>}
      {u.status === 'PENDING' && fallbackUrl && <InvitationLink url={fallbackUrl} />}

      <div className="grid gap-6 xl:grid-cols-[1fr_380px] xl:items-start">
        <section className="flex min-w-0 flex-col gap-4">
          {cycles.isLoading ? (
            <SectionLoader />
          ) : cycles.data && cycles.data.cycles.length > 0 ? (
            <>
              <StatsGrid stats={cycles.data.stats} />
              <p className="text-sm text-muted">{t('admin.selectDayHint')}</p>
              {cycles.data.cycles.map((c) => (
                <CycleCard
                  key={c.startDate}
                  cycle={c}
                  selectedDate={selectedDate}
                  highlightDates={commentedDates}
                  onSelectDay={(d) => setSelectedDate((cur) => (cur === d ? null : d))}
                />
              ))}
              <Card>
                <StampLegend />
              </Card>
            </>
          ) : (
            <Card className="py-12 text-center text-muted">{t('admin.noRecords')}</Card>
          )}
        </section>

        <Card className="flex flex-col gap-4 xl:sticky xl:top-10">
          <SectionTitle>{t('admin.feedback')}</SectionTitle>
          {selectedDay?.observation && (
            <div className="rounded-2xl bg-surface-2 p-3 text-xs">
              <p className="mb-1 font-bold">{formatDate(selectedDay.date, 'PPPP', i18n.language)}</p>
              <p>
                {t(`observation.sensation.${selectedDay.observation.sensation}.title`)} · {t(`observation.mucus.${selectedDay.observation.mucus}.title`)} ·{' '}
                {t(`observation.bleeding.${selectedDay.observation.bleeding}`)}
              </p>
              {selectedDay.observation.notes && <p className="mt-1 italic text-muted">“{selectedDay.observation.notes}”</p>}
            </div>
          )}
          <form onSubmit={sendFeedback} className="flex flex-col gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold">
              {selectedDate ? (
                <Badge tone="primary">
                  {t('admin.feedbackAboutDay', { date: formatDate(selectedDate, 'd MMM', i18n.language) })}
                  <button type="button" onClick={() => setSelectedDate(null)} aria-label={t('common.close')} className="-my-3 -mr-2 grid size-11 place-items-center">
                    <X className="size-3" />
                  </button>
                </Badge>
              ) : (
                <Badge>{t('admin.feedbackGeneral')}</Badge>
              )}
            </div>
            <label className="sr-only" htmlFor="feedback-body">
              {t('admin.feedback')}
            </label>
            <textarea
              id="feedback-body"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={2000}
              placeholder={t('admin.feedbackPlaceholder', { name: u.firstName })}
              className="min-h-24 w-full rounded-2xl border border-line bg-surface px-4 py-3 text-base sm:text-sm focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15"
            />
            <Button type="submit" size="sm" className="self-end" loading={actions.sendFeedback.isPending} disabled={!message.trim()}>
              <Send className="size-4" /> {t('admin.send')}
            </Button>
          </form>
          {feedback.data && feedback.data.length > 0 ? (
            <FeedbackList items={feedback.data} showReadState />
          ) : (
            <p className="text-sm text-muted">{t('admin.noFeedback')}</p>
          )}
        </Card>
      </div>
    </div>
  );
}
