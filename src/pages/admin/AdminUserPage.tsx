import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, Ban, CheckCircle2, ChevronRight, GraduationCap, Mail, Pencil, ShieldCheck, Trash2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CycleCard } from '../../components/chart/CycleCard';
import { ExportChartButton } from '../../components/chart/ExportChartButton';
import { StampLegend } from '../../components/chart/Stamp';
import { StatsGrid } from '../../components/chart/StatsGrid';
import { BipSettings } from '../../components/BipSettings';
import { ChatThread } from '../../components/ChatThread';
import { InvitationLink } from '../../components/InvitationLink';
import { Button } from '../../components/ui/Button';
import { Avatar, Badge, Card, SectionTitle } from '../../components/ui/Card';
import { SectionLoader } from '../../components/ui/Spinner';
import { useToast } from '../../components/ui/Toast';
import { useAdminUser, useAdminUserActions, useAdminUserChat, useAdminUserConsent, useAdminUserCycles, useAdminUserAppointments, useAdminUserNotes, useAdminUsers, useSaveDayNote } from '../../hooks/queries';
import { appointmentTime, localDate } from '../../lib/appointments';
import { ConsentDetails } from '../../components/ConsentDetails';
import { UserAppointmentsCard } from '../../components/appointments/UserAppointmentsCard';
import { useErrorMessage } from '../../hooks/useErrorMessage';
import { formatDate } from '../../lib/dates';
import { useAuth } from '../../auth/AuthProvider';
import type { User } from '../../lib/types';
import { UserFormDialog } from './UserFormDialog';

export function AdminUserPage() {
  const { id = '' } = useParams();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const { user: actor } = useAuth();
  const user = useAdminUser(id);
  const [editOpen, setEditOpen] = useState(false);
  const actions = useAdminUserActions(id);
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null);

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

  const u = user.data.user;
  const instructor = user.data.instructor;
  const linked = user.data.linkedAccount;
  const fullName = `${u.firstName} ${u.lastName}`.trim();
  const onError = (err: unknown) => toast(errorMessage(err)!, 'error');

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
            {u.role === 'ADMIN' && (
              <Badge tone="primary">
                <GraduationCap className="size-3.5" /> {t('admin.roles.ADMIN')}
              </Badge>
            )}
          </div>
          <p className="text-muted">{u.email}</p>
          {linked && (
            <p className="text-sm text-muted">
              {t('couple.adminLinked', { name: `${linked.firstName} ${linked.lastName}`.trim() })} ·{' '}
              {linked.sharesTheirChart ? t('couple.adminPartner', { name: linked.firstName }) : t('couple.adminOwner')}
            </p>
          )}
          {u.role === 'USER' && actor?.role === 'SUPERADMIN' && (
            <p className="text-sm text-muted">
              {instructor ? t('admin.instructorOf', { name: `${instructor.firstName} ${instructor.lastName}`.trim() }) : t('admin.noInstructor')}
            </p>
          )}
          <p className="text-xs text-muted">{t('admin.memberSince', { date: formatDate(u.createdAt.slice(0, 10), 'PP', i18n.language) })}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="soft" size="sm" onClick={() => setEditOpen(true)}>
            <Pencil className="size-4" /> {t('admin.edit')}
          </Button>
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

      {u.role === 'ADMIN' ? <AssignedUsers instructorId={u.id} /> : <ChartSupervision user={u} />}

      <UserFormDialog open={editOpen} onClose={() => setEditOpen(false)} user={u} />
    </div>
  );
}

/** Consent signed by the user for their instructor (with previous ones), or the pending notice. */
function ConsentCard({ userId, name }: { userId: string; name: string }) {
  const { t } = useTranslation();
  const consent = useAdminUserConsent(userId);
  if (!consent.data) return null;
  const { required, current, history } = consent.data;
  if (!required && !current && history.length === 0) return null;
  const previous = history.filter((c) => c.id !== current?.id);
  return (
    <Card className="flex flex-col gap-4">
      <SectionTitle className="flex items-center gap-2">
        <ShieldCheck className="size-5 text-primary" aria-hidden="true" /> {t('consent.sectionTitle')}
      </SectionTitle>
      {required ? (
        <p className="rounded-2xl bg-accent-soft p-3 text-sm text-accent">{t('consent.adminPending', { name })}</p>
      ) : (
        current && <ConsentDetails consent={current} pdfPath={`/admin/users/${userId}/consent/${current.id}/pdf`} />
      )}
      {previous.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer font-semibold text-muted">{t('consent.previous', { count: previous.length })}</summary>
          <div className="mt-3 flex flex-col gap-4">
            {previous.map((c) => (
              <ConsentDetails key={c.id} consent={c} pdfPath={`/admin/users/${userId}/consent/${c.id}/pdf`} />
            ))}
          </div>
        </details>
      )}
    </Card>
  );
}

/** Chart + comments of a USER. */
function ChartSupervision({ user }: { user: User }) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const consent = useAdminUserConsent(user.id);
  // Without the user's consent the chart stays hidden
  const allowed = consent.data ? !consent.data.required : false;
  const cycles = useAdminUserCycles(user.id, allowed);
  const notesQuery = useAdminUserNotes(user.id, allowed);
  const saveNote = useSaveDayNote(user.id);
  const sessionsQuery = useAdminUserAppointments(user.id);
  const notes = useMemo(() => {
    const byDate = new Map((notesQuery.data ?? []).map((n) => [n.date, n.body]));
    const sessionsByDate = new Map<string, { id: string; time: string; notes: string | null }[]>();
    for (const a of sessionsQuery.data ?? []) {
      const day = localDate(a.startsAt);
      sessionsByDate.set(day, [...(sessionsByDate.get(day) ?? []), { id: a.id, time: appointmentTime(a.startsAt, i18n.language), notes: a.staffNotes ?? null }]);
    }
    return {
      get: (date: string) => byDate.get(date),
      save: (date: string, body: string) => saveNote.mutateAsync({ date, body }),
      sessions: (date: string) => sessionsByDate.get(date) ?? [],
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notesQuery.data, sessionsQuery.data, i18n.language]);
  const chat = useAdminUserChat(user.id, true);
  const actions = useAdminUserActions(user.id);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const onError = (err: unknown) => toast(errorMessage(err)!, 'error');

  const commentedDates = useMemo(() => new Set((chat.data ?? []).flatMap((m) => (m.date ? [m.date] : []))), [chat.data]);
  const unread = chat.data?.some((m) => !m.mine && !m.readAt);

  // Opening the user page marks their messages as read
  useEffect(() => {
    if (unread && !actions.readChat.isPending) actions.readChat.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unread]);
  const selectedDay = useMemo(
    () => cycles.data?.cycles.flatMap((c) => c.days).find((d) => d.date === selectedDate),
    [cycles.data, selectedDate],
  );


  return (
      <div className="grid gap-6 xl:grid-cols-[1fr_380px] xl:items-start">
        <section className="flex min-w-0 flex-col gap-4">
          <ConsentCard userId={user.id} name={user.firstName} />
          {user.status === 'ACTIVE' && <UserAppointmentsCard userId={user.id} userName={user.firstName} />}
          {allowed && <BipSettings endpoint={`/admin/users/${user.id}/charting`} invalidate={[['admin', 'user', user.id]]} />}
          {!allowed ? (
            consent.isLoading && <SectionLoader />
          ) : cycles.isLoading ? (
            <SectionLoader />
          ) : cycles.data && cycles.data.cycles.length > 0 ? (
            <>
              <StatsGrid stats={cycles.data.stats} />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-muted">{t('notes.hint')}</p>
                <ExportChartButton
                  path={`/admin/users/${user.id}/cycles/pdf`}
                  currentCycleStart={cycles.data.cycles.find((c) => c.isCurrent)?.startDate}
                />
              </div>
              {cycles.data.cycles.map((c) => (
                <CycleCard
                  key={c.startDate}
                  cycle={c}
                  large={c.isCurrent}
                  expandable
                  notes={notes}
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
          <SectionTitle>{t('chat.withUser', { name: user.firstName })}</SectionTitle>
          {selectedDay?.observation && (
            <div className="rounded-2xl bg-ink/[0.04] p-3 text-xs dark:bg-white/[0.05]">
              <p className="mb-1 font-bold">{formatDate(selectedDay.date, 'PPPP', i18n.language)}</p>
              <p>
                {t(`observation.sensation.${selectedDay.observation.sensation}.title`)} · {t(`observation.mucus.${selectedDay.observation.mucus}.title`)} ·{' '}
                {t(`observation.bleeding.${selectedDay.observation.bleeding}`)}
              </p>
              {selectedDay.observation.sensationText && (
                <p className="mt-1 text-muted">
                  {t('observation.sensation.label')}: <span className="italic">“{selectedDay.observation.sensationText}”</span>
                </p>
              )}
              {selectedDay.observation.mucusText && (
                <p className="text-muted">
                  {t('observation.mucus.label')}: <span className="italic">“{selectedDay.observation.mucusText}”</span>
                </p>
              )}
              {selectedDay.observation.notes && <p className="mt-1 italic text-muted">“{selectedDay.observation.notes}”</p>}
            </div>
          )}
          <ChatThread
            className="max-h-[28rem] min-h-48"
            messages={chat.data}
            empty={t('chat.emptyStaff', { name: user.firstName })}
            placeholder={t('chat.placeholderStaff', { name: user.firstName })}
            sending={actions.sendMessage.isPending}
            onOpenDay={(date) => setSelectedDate(date)}
            onSend={(body) =>
              actions.sendMessage
                .mutateAsync({ body, date: selectedDate })
                .then(() => setSelectedDate(null))
                .catch(onError)
            }
            composerTop={
              <div className="flex items-center gap-2 text-xs font-semibold">
                {selectedDate ? (
                  <Badge tone="primary">
                    {t('chat.aboutDay', { date: formatDate(selectedDate, 'd MMM', i18n.language) })}
                    <button type="button" onClick={() => setSelectedDate(null)} aria-label={t('common.close')} className="-my-3 -mr-2 grid size-11 place-items-center">
                      <X className="size-3" />
                    </button>
                  </Badge>
                ) : (
                  <span className="text-muted">{t('admin.selectDayHint')}</span>
                )}
              </div>
            }
          />
        </Card>
      </div>
  );
}

/** Users supervised by an ADMIN (instructor). */
function AssignedUsers({ instructorId }: { instructorId: string }) {
  const { t } = useTranslation();
  const users = useAdminUsers({ adminId: instructorId });
  return (
    <Card>
      <SectionTitle className="mb-4">{t('admin.assignedTitle')}</SectionTitle>
      {users.isLoading ? (
        <SectionLoader />
      ) : !users.data?.length ? (
        <p className="text-sm text-muted">{t('admin.noAssigned')}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {users.data.map((u) => (
            <li key={u.id}>
              <Link to={`/admin/users/${u.id}`} className="flex min-h-11 items-center gap-3 rounded-[1.25rem] p-2 hover:bg-ink/[0.04]">
                <Avatar name={`${u.firstName} ${u.lastName}`} className="size-10 text-sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">
                    {u.firstName} {u.lastName}
                  </span>
                  <span className="block truncate text-xs text-muted">{u.email}</span>
                </span>
                <Badge tone={u.status === 'ACTIVE' ? 'success' : u.status === 'PENDING' ? 'primary' : 'neutral'}>{t(`admin.status.${u.status}`)}</Badge>
                <ChevronRight className="size-4 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
