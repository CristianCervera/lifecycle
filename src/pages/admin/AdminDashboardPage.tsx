import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { motion } from 'motion/react';
import { Activity, ChevronRight, Clock, Search, UserPlus, Users, UserCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Stamp } from '../../components/chart/Stamp';
import { Button } from '../../components/ui/Button';
import { Avatar, Badge, Card, PageHeader } from '../../components/ui/Card';
import { SectionLoader } from '../../components/ui/Spinner';
import { useAdminStats, useAdminUsers } from '../../hooks/queries';
import { cn } from '../../lib/cn';
import { daysBetween, todayIso } from '../../lib/dates';
import type { ManagedUser, UserStatus } from '../../lib/types';
import { InviteUserDialog } from './InviteUserDialog';

type Filter = 'all' | UserStatus;

const statusTone = { ACTIVE: 'success', PENDING: 'primary', DISABLED: 'neutral' } as const;

function UserRow({ user, index }: { user: ManagedUser; index: number }) {
  const { t } = useTranslation();
  const since = user.lastObservation ? daysBetween(todayIso(), user.lastObservation) : null;
  return (
    <motion.li initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index, 10) * 0.03 }}>
      <Link
        to={`/admin/users/${user.id}`}
        className="group flex items-center gap-4 rounded-3xl border border-line/70 bg-surface p-4 transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5"
      >
        <Avatar name={`${user.firstName} ${user.lastName}`} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate font-bold">
              {user.firstName} {user.lastName}
            </p>
            <Badge tone={statusTone[user.status]}>{t(`admin.status.${user.status}`)}</Badge>
            {user.role === 'ADMIN' && <Badge tone="accent">{t('admin.roles.ADMIN')}</Badge>}
          </div>
          <p className="truncate text-sm text-muted">{user.email}</p>
        </div>
        <div className="hidden text-right text-sm sm:block">
          {user.currentCycle ? (
            <p className="font-semibold">{t('admin.cycleDay', { day: user.currentCycle.day })}</p>
          ) : (
            <p className="text-muted">{t('admin.noRecords')}</p>
          )}
          {since !== null && (
            <p className={cn('text-xs', since > 3 ? 'text-accent' : 'text-muted')}>
              {since === 0 ? t('common.today') : t('common.daysAgo', { count: since })}
            </p>
          )}
        </div>
        {user.currentCycle?.todayStamp ? <Stamp stamp={user.currentCycle.todayStamp} size="sm" /> : <Stamp stamp="NONE" size="sm" />}
        <ChevronRight className="size-5 text-muted transition group-hover:translate-x-0.5 group-hover:text-primary" />
      </Link>
    </motion.li>
  );
}

export function AdminDashboardPage() {
  const { t } = useTranslation();
  const stats = useAdminStats();
  const users = useAdminUsers();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (users.data ?? []).filter(
      (u) =>
        (filter === 'all' || u.status === filter) &&
        (!q || `${u.firstName} ${u.lastName} ${u.email}`.toLowerCase().includes(q)),
    );
  }, [users.data, query, filter]);

  const cards = [
    { label: t('admin.stats.total'), value: stats.data?.totalUsers, icon: Users, className: 'bg-brand-gradient text-white' },
    { label: t('admin.stats.active'), value: stats.data?.activeUsers, icon: UserCheck },
    { label: t('admin.stats.pending'), value: stats.data?.pendingUsers, icon: Clock },
    { label: t('admin.stats.charting'), value: stats.data?.chartingThisWeek, icon: Activity },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t('admin.title')}
        subtitle={t('admin.subtitle')}
        action={
          <Button onClick={() => setInviteOpen(true)}>
            <UserPlus className="size-4.5" /> {t('admin.invite')}
          </Button>
        }
      />

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((c, i) => (
          <motion.div
            key={c.label}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.05 }}
            className={cn('rounded-3xl border border-line/60 bg-surface p-4', c.className && `border-0 ${c.className}`)}
          >
            <c.icon className={cn('mb-3 size-5', c.className ? 'text-white/80' : 'text-primary')} />
            <dt className={cn('text-xs font-semibold', c.className ? 'text-white/80' : 'text-muted')}>{c.label}</dt>
            <dd className="font-display text-3xl font-bold">{c.value ?? '—'}</dd>
          </motion.div>
        ))}
      </dl>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <span className="sr-only">{t('common.search')}</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4.5 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('admin.searchPlaceholder')}
            className="w-full rounded-full border border-line bg-surface min-h-11 py-3 pl-11 pr-4 text-base focus:border-primary sm:text-sm focus:outline-none focus:ring-4 focus:ring-primary/15"
          />
        </label>
        <div className="scrollbar-none flex gap-1.5 overflow-x-auto">
          {(['all', 'ACTIVE', 'PENDING', 'DISABLED'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              aria-pressed={filter === f}
              className={cn(
                'min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold transition',
                filter === f ? 'bg-ink text-bg' : 'bg-surface text-muted hover:text-ink',
              )}
            >
              {t(`admin.filters.${f}`)}
            </button>
          ))}
        </div>
      </div>

      {users.isLoading ? (
        <SectionLoader />
      ) : !users.data?.length ? (
        <Card className="flex flex-col items-center gap-4 py-14 text-center">
          <UserPlus className="size-10 text-primary" />
          <p className="text-muted">{t('admin.empty')}</p>
          <Button onClick={() => setInviteOpen(true)}>{t('admin.invite')}</Button>
        </Card>
      ) : filtered.length === 0 ? (
        <p className="py-10 text-center text-muted">{t('admin.noResults')}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {filtered.map((u, i) => (
            <UserRow key={u.id} user={u} index={i} />
          ))}
        </ul>
      )}

      <InviteUserDialog open={inviteOpen} onClose={() => setInviteOpen(false)} />
    </div>
  );
}
