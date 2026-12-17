import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { motion } from 'motion/react';
import { Activity, ChevronRight, GraduationCap, MessageCircle, Search, ShieldAlert, UserPlus, Users, UserCheck, UserX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../auth/AuthProvider';
import { Stamp } from '../../components/chart/Stamp';
import { Button } from '../../components/ui/Button';
import { Avatar, Badge, Card, PageHeader } from '../../components/ui/Card';
import { SectionLoader } from '../../components/ui/Spinner';
import { useQueryClient } from '@tanstack/react-query';
import { prefetchAdminUser, useAdminStats, useAdminUsers } from '../../hooks/queries';
import { cn } from '../../lib/cn';
import { daysBetween, todayIso } from '../../lib/dates';
import type { ManageableRole, ManagedUser, UserStatus } from '../../lib/types';
import { ClaimUserDialog } from './ClaimUserDialog';
import { UserFormDialog } from './UserFormDialog';

type Filter = 'all' | UserStatus | 'NO_INSTRUCTOR';
type RoleFilter = 'all' | ManageableRole;

const statusTone = { ACTIVE: 'success', PENDING: 'primary', DISABLED: 'neutral' } as const;

/** Card of a person in the grid: photo, name, state and where they are in their cycle. */
function PersonCard({ user, index, showInstructor }: { user: ManagedUser; index: number; showInstructor: boolean }) {
  const { t } = useTranslation();
  const isAdmin = user.role === 'ADMIN';
  const qc = useQueryClient();
  const prefetch = () => prefetchAdminUser(qc, user.id);
  const since = user.lastObservation ? daysBetween(todayIso(), user.lastObservation) : null;
  const fullName = `${user.firstName} ${user.lastName}`.trim();
  return (
    <motion.li initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index, 12) * 0.03 }} className="flex">
      <Link
        to={`/admin/users/${user.id}`}
        onPointerEnter={prefetch}
        onTouchStart={prefetch}
        onFocus={prefetch}
        className="glass-card group flex w-full min-w-0 flex-col gap-3 rounded-[1.75rem] p-4 transition-transform sm:gap-4 sm:p-5 hover:-translate-y-0.5 active:scale-[0.99]"
      >
        <div className="flex items-start justify-between gap-3">
          <span className="relative">
            <Avatar name={fullName} src={user.avatarPath} className="size-14 rounded-[1.25rem] text-lg sm:size-16 sm:rounded-[1.4rem] sm:text-xl" />
            {user.unreadMessages > 0 && (
              <span className="absolute -right-1.5 -top-1.5 grid min-w-5 place-items-center rounded-full bg-accent px-1.5 text-[11px] font-bold leading-5 text-white" aria-hidden="true">
                {user.unreadMessages > 9 ? '9+' : user.unreadMessages}
              </span>
            )}
          </span>
          {isAdmin ? (
            <span className="grid size-10 place-items-center rounded-[12px] bg-primary-soft text-primary">
              <GraduationCap className="size-5" />
            </span>
          ) : (
            user.currentCycle && <Stamp stamp={user.currentCycle.todayStamp ?? 'NONE'} size="sm" />
          )}
        </div>

        <div className="min-w-0">
          <p className="truncate font-display text-base font-bold leading-tight sm:text-lg">{fullName}</p>
          <p className="truncate text-xs text-muted sm:text-sm">{user.email}</p>
          {showInstructor && !isAdmin && (
            <p className="truncate text-xs text-muted">{user.instructor ? t('admin.instructorOf', { name: `${user.instructor.firstName} ${user.instructor.lastName}`.trim() }) : t('admin.noInstructor')}</p>
          )}
        </div>

        {(user.status !== 'ACTIVE' || user.consentPending || user.unreadMessages > 0 || isAdmin) && (
          <div className="flex flex-wrap gap-1.5">
            {user.status !== 'ACTIVE' && <Badge tone={statusTone[user.status]}>{t(`admin.status.${user.status}`)}</Badge>}
            {user.consentPending && (
              <Badge tone="neutral">
                <ShieldAlert className="size-3.5" aria-hidden="true" /> {t('consent.badge')}
              </Badge>
            )}
            {user.unreadMessages > 0 && (
              <Badge tone="accent">
                <MessageCircle className="size-3.5" aria-hidden="true" /> {t('chat.unread', { count: user.unreadMessages })}
              </Badge>
            )}
            {isAdmin && (
              <Badge tone="primary">
                <GraduationCap className="size-3.5" /> {t('admin.roles.ADMIN')}
              </Badge>
            )}
          </div>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-ink/10 pt-3 text-xs sm:text-sm">
          {isAdmin ? (
            <p className="font-semibold">{t('admin.assignedUsers', { count: user.assignedUsers ?? 0 })}</p>
          ) : user.currentCycle ? (
            <p className="font-semibold">{t('admin.cycleDay', { day: user.currentCycle.day })}</p>
          ) : (
            <p className="text-muted">{t('admin.noRecords')}</p>
          )}
          <span className="flex items-center gap-1">
            {since !== null && (
              <span className={cn('text-xs', since > 3 ? 'font-semibold text-accent' : 'text-muted')}>
                {since === 0 ? t('common.today') : t('common.daysAgo', { count: since })}
              </span>
            )}
            <ChevronRight className="size-4.5 text-muted transition group-hover:translate-x-0.5 group-hover:text-primary" />
          </span>
        </div>
      </Link>
    </motion.li>
  );
}

export function AdminDashboardPage() {
  const { t } = useTranslation();
  const { user: actor } = useAuth();
  const isSuper = actor?.role === 'SUPERADMIN';
  const stats = useAdminStats(isSuper);
  const users = useAdminUsers();
  const [createOpen, setCreateOpen] = useState(false);
  const [claimOpen, setClaimOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (users.data ?? []).filter(
      (u) =>
        (filter === 'all' || u.status === filter || (filter === 'NO_INSTRUCTOR' && u.role === 'USER' && !u.instructor)) &&
        (roleFilter === 'all' || u.role === roleFilter) &&
        (!q || `${u.firstName} ${u.lastName} ${u.email}`.toLowerCase().includes(q)),
    );
  }, [users.data, query, filter, roleFilter]);

  const cards = [
    { label: t('admin.stats.total'), value: stats.data?.totalUsers, icon: Users, className: 'glass-tint' },
    isSuper
      ? { label: t('admin.stats.admins'), value: stats.data?.totalAdmins, icon: GraduationCap }
      : { label: t('admin.stats.active'), value: stats.data?.activeUsers, icon: UserCheck },
    isSuper
      ? { label: t('admin.stats.active'), value: stats.data?.activeUsers, icon: UserCheck }
      : { label: t('admin.stats.disabled'), value: stats.data?.disabledUsers, icon: UserX },
    { label: t('admin.stats.charting'), value: stats.data?.chartingThisWeek, icon: Activity },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={isSuper ? t('admin.titleAll') : t('admin.title')}
        subtitle={isSuper ? t('admin.subtitleAll') : t('admin.subtitle')}
        action={
          <div className="flex flex-wrap gap-2">
            {!isSuper && (
              <Button variant="secondary" onClick={() => setClaimOpen(true)}>
                <UserCheck className="size-4.5" /> {t('claim.cta')}
              </Button>
            )}
            <Button onClick={() => setCreateOpen(true)}>
              <UserPlus className="size-4.5" /> {isSuper ? t('admin.createAny') : t('admin.create')}
            </Button>
          </div>
        }
      />

      {isSuper && (
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {cards.map((c, i) => (
            <motion.div
              key={c.label}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.05 }}
              className={cn('rounded-[1.75rem] p-4', c.className ?? 'glass-card')}
            >
              <c.icon className={cn('mb-3 size-5', c.className ? 'text-white/80' : 'text-primary')} />
              <dt className={cn('text-xs font-semibold', c.className ? 'text-white/80' : 'text-muted')}>{c.label}</dt>
              <dd className="font-display text-3xl font-bold">{c.value ?? '—'}</dd>
            </motion.div>
          ))}
        </dl>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <span className="sr-only">{t('common.search')}</span>
          <Search className="pointer-events-none absolute z-10 left-4 top-1/2 size-4.5 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('admin.searchPlaceholder')}
            className="glass-clear min-h-11 w-full rounded-full py-3 pl-11 pr-4 text-base focus:outline-none focus:ring-4 focus:ring-primary/20 sm:text-sm"
          />
        </label>
        {isSuper && (
          <label className="shrink-0">
            <span className="sr-only">{t('admin.role')}</span>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as RoleFilter)}
              className="glass-clear min-h-11 rounded-full px-4 text-base font-semibold sm:text-sm"
            >
              {(['all', 'ADMIN', 'USER'] as const).map((r) => (
                <option key={r} value={r}>
                  {t(`admin.roleFilters.${r}`)}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="scrollbar-none flex gap-1.5 overflow-x-auto">
          {(['all', 'ACTIVE', 'DISABLED', ...(isSuper ? (['NO_INSTRUCTOR'] as const) : [])] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              aria-pressed={filter === f}
              className={cn(
                'min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold transition',
                filter === f ? 'glass-tint' : 'glass-clear text-muted hover:text-ink',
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
          <Button onClick={() => setCreateOpen(true)}>{isSuper ? t('admin.createAny') : t('admin.create')}</Button>
        </Card>
      ) : filtered.length === 0 ? (
        <p className="py-10 text-center text-muted">{t('admin.noResults')}</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 xl:grid-cols-3">
          {filtered.map((u, i) => (
            <PersonCard key={u.id} user={u} index={i} showInstructor={isSuper} />
          ))}
        </ul>
      )}

      <UserFormDialog open={createOpen} onClose={() => setCreateOpen(false)} />
      {claimOpen && <ClaimUserDialog open onClose={() => setClaimOpen(false)} />}
    </div>
  );
}
