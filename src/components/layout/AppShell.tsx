import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { motion } from 'motion/react';
import { BookOpen, CalendarClock, CalendarDays, ChevronLeft, LogOut, MessageCircle, Plus, Settings, Sun, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../auth/AuthProvider';
import { cn } from '../../lib/cn';
import { useScrollCompact } from '../../hooks/useScrollCompact';
import { useAdminChatUnread, useChatUnread } from '../../hooks/queries';
import { NotificationPrompt } from '../NotificationPrompt';
import { InstallBanner } from '../pwa/InstallBanner';
import { AccountMenu } from './AccountMenu';
import { todayIso } from '../../lib/dates';
import { isStaff } from '../../lib/types';
import { Avatar } from '../ui/Card';
import { Wordmark } from '../ui/Logo';

interface NavItem {
  to: string;
  label: string;
  icon: typeof Sun;
  primary?: boolean;
  /** Unread counter shown on the item. */
  badge?: number;
}

export function useNavItems(): NavItem[] {
  const { t } = useTranslation();
  const { user } = useAuth();
  const staff = isStaff(user?.role);
  const userUnread = useChatUnread(!staff && !!user);
  const staffUnread = useAdminChatUnread(staff);
  if (staff) {
    return [
      { to: '/admin', label: t('nav.dashboard'), icon: Users },
      { to: '/admin/messages', label: t('nav.messages'), icon: MessageCircle, badge: staffUnread.data },
      { to: '/admin/agenda', label: t('nav.agenda'), icon: CalendarClock },
      { to: '/learn', label: t('nav.learn'), icon: BookOpen },
      { to: '/settings', label: t('nav.settings'), icon: Settings },
    ];
  }
  return [
    { to: '/today', label: t('nav.today'), icon: Sun },
    { to: '/chart', label: t('nav.chart'), icon: CalendarDays },
    { to: '/messages', label: t('nav.messages'), icon: MessageCircle, badge: userUnread.data },
    { to: `/log/${todayIso()}`, label: t('nav.log'), icon: Plus, primary: true },
    { to: '/learn', label: t('nav.learn'), icon: BookOpen },
    { to: '/settings', label: t('nav.settings'), icon: Settings },
  ];
}

function UnreadBadge({ count, className }: { count: number; className?: string }) {
  const { t } = useTranslation();
  return (
    <span className={cn('relative grid min-w-5 place-items-center rounded-full bg-accent px-1.5 text-[11px] font-bold leading-5 text-white', className)} aria-label={t('chat.unread', { count })}>
      {count > 9 ? '9+' : count}
    </span>
  );
}

export function AppShell() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const items = useNavItems();
  const location = useLocation();
  const compact = useScrollCompact();
  const navigate = useNavigate();
  // Editing views (daily log) hide the tab bar on mobile and show a back button, as in iOS.
  const editing = location.pathname.startsWith('/log/');
  const isActive = (to: string) => location.pathname === to || (to.startsWith('/log') && location.pathname.startsWith('/log')) || (to === '/admin' && location.pathname.startsWith('/admin/users')) || (to === '/admin/messages' && location.pathname.startsWith('/admin/messages'));

  return (
    <div className="min-h-dvh bg-aurora lg:grid lg:grid-cols-[296px_minmax(0,1fr)]">
      {/* Desktop: floating glass sidebar */}
      <aside className="sticky top-0 hidden h-dvh p-3 lg:block">
        <div className="glass flex h-full flex-col rounded-[2rem] p-5">
          <Wordmark className="mb-8 px-2 pt-1" />
          <nav aria-label={t('nav.menu')} className="flex flex-1 flex-col gap-1">
            {items.map((item) => {
              const active = isActive(item.to);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={cn('relative flex min-h-11 items-center gap-3 rounded-full px-4 py-2.5 text-[15px] font-semibold transition-colors', active ? 'text-white' : 'text-muted hover:text-ink')}
                >
                  {active && <motion.span layoutId="sidebar-lens" className="glass-tint absolute inset-0 -z-0 rounded-full" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                  <item.icon className="relative size-5" />
                  <span className="relative flex-1">{item.label}</span>
                  {!!item.badge && <UnreadBadge count={item.badge} />}
                </NavLink>
              );
            })}
          </nav>
          {user && (
            <div className="glass-clear flex items-center gap-3 rounded-[1.5rem] p-2.5">
              <NavLink to="/profile" aria-label={t('profile.title')} className="flex min-w-0 flex-1 items-center gap-3 rounded-full">
                <Avatar name={`${user.firstName} ${user.lastName}`} src={user.avatarPath} className="size-10 rounded-full text-sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{user.firstName}</p>
                  <p className="truncate text-xs text-muted">{user.email}</p>
                </div>
              </NavLink>
              <button onClick={() => void logout()} className="grid size-11 place-items-center rounded-full text-muted hover:text-ink" aria-label={t('common.logout')}>
                <LogOut className="size-4.5" />
              </button>
            </div>
          )}
        </div>
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col">
        {/* Mobile: transparent bar with scroll-edge blur and glass controls */}
        <header className="sticky top-0 z-30 lg:hidden">
          <div className="scroll-edge-top absolute inset-0 -bottom-6" aria-hidden="true" />
          <div className="relative flex items-center justify-between px-4 pb-2 pt-[max(env(safe-area-inset-top),0.75rem)]">
            {editing ? (
              <button
                type="button"
                onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/today'))}
                className="glass-clear inline-flex min-h-11 items-center gap-1 rounded-full py-1.5 pl-2 pr-4 font-semibold text-primary active:scale-105"
              >
                <ChevronLeft className="size-5" /> {t('common.back')}
              </button>
            ) : (
              <span className="glass-clear inline-flex items-center rounded-full py-1.5 pl-1.5 pr-4">
                <Wordmark className="[&_svg]:size-8 [&_span]:text-lg" />
              </span>
            )}
            {user && <AccountMenu />}
          </div>
        </header>

        {user?.role === 'USER' && <NotificationPrompt />}

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-32 pt-4 sm:px-8 lg:pb-12 lg:pt-10">
          {/* Enter-only transition: the new route renders and starts fetching at once */}
          <motion.div key={location.pathname} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.14 }}>
            {!editing && <InstallBanner />}
            <Outlet />
          </motion.div>
        </main>

        {/* Mobile: floating glass tab bar (minimises while scrolling down) + separate action button */}
        <nav aria-label={t('nav.menu')} className={cn('pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] lg:hidden', editing && 'hidden')}>
          <div className="flex items-end justify-center gap-2.5">
            <motion.ul layout className={cn('glass-strong pointer-events-auto flex items-center rounded-full p-1.5', compact ? 'gap-0' : 'flex-1 justify-around')} transition={{ type: 'spring', stiffness: 380, damping: 32 }}>
              {items.filter((i) => !i.primary).map((item) => {
                const active = isActive(item.to);
                return (
                  <motion.li layout key={item.to} className={cn(compact && !active && 'hidden')}>
                    <NavLink
                      to={item.to}
                      aria-label={item.badge ? `${item.label} · ${t('chat.unread', { count: item.badge })}` : item.label}
                      aria-current={active ? 'page' : undefined}
                      className={cn('relative flex min-h-12 min-w-14 flex-col items-center justify-center gap-0.5 rounded-full px-3 text-[11px] font-semibold', active ? 'text-primary' : 'text-ink/70')}
                    >
                      {active && <motion.span layoutId="tab-lens" className="glass-lens absolute inset-0 rounded-full" transition={{ type: 'spring', stiffness: 460, damping: 34 }} />}
                      <span className="relative">
                        <item.icon className="size-5.5" />
                        {!!item.badge && <UnreadBadge count={item.badge} className="absolute -right-2.5 -top-1.5" />}
                      </span>
                      {!compact && <span className="relative">{item.label}</span>}
                    </NavLink>
                  </motion.li>
                );
              })}
            </motion.ul>
            {items.filter((i) => i.primary).map((item) => (
              <NavLink key={item.to} to={item.to} aria-label={item.label} className="glass-tint pointer-events-auto grid size-[3.75rem] shrink-0 place-items-center rounded-full">
                <item.icon className="size-7" />
              </NavLink>
            ))}
          </div>
        </nav>
      </div>
    </div>
  );
}
