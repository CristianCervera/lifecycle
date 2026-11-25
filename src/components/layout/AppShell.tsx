import { NavLink, Outlet, useLocation } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { BookOpen, CalendarDays, LayoutDashboard, LogOut, Plus, Settings, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../auth/AuthProvider';
import { cn } from '../../lib/cn';
import { todayIso } from '../../lib/dates';
import { isStaff } from '../../lib/types';
import { Avatar } from '../ui/Card';
import { Wordmark } from '../ui/Logo';

interface NavItem {
  to: string;
  label: string;
  icon: typeof Sun;
  primary?: boolean;
}

export function useNavItems(): NavItem[] {
  const { t } = useTranslation();
  const { user } = useAuth();
  if (isStaff(user?.role)) {
    return [
      { to: '/admin', label: t('nav.dashboard'), icon: LayoutDashboard },
      { to: '/learn', label: t('nav.learn'), icon: BookOpen },
      { to: '/settings', label: t('nav.settings'), icon: Settings },
    ];
  }
  return [
    { to: '/today', label: t('nav.today'), icon: Sun },
    { to: '/chart', label: t('nav.chart'), icon: CalendarDays },
    { to: `/log/${todayIso()}`, label: t('nav.log'), icon: Plus, primary: true },
    { to: '/learn', label: t('nav.learn'), icon: BookOpen },
    { to: '/settings', label: t('nav.settings'), icon: Settings },
  ];
}

export function AppShell() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const items = useNavItems();
  const location = useLocation();

  return (
    <div className="min-h-dvh bg-aurora lg:grid lg:grid-cols-[272px_1fr]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line/60 bg-surface/60 p-6 backdrop-blur-xl lg:flex">
        <Wordmark className="mb-10 px-2" />
        <nav aria-label={t('nav.menu')} className="flex flex-1 flex-col gap-1">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'group relative flex items-center gap-3 rounded-2xl px-4 py-3 text-[15px] font-semibold transition-colors',
                  isActive || (item.to.startsWith('/log') && location.pathname.startsWith('/log'))
                    ? 'bg-primary text-on-primary shadow-lg shadow-primary/20'
                    : 'text-muted hover:bg-surface-2 hover:text-ink',
                )
              }
            >
              <item.icon className="size-5" />
              {item.label}
            </NavLink>
          ))}
        </nav>
        {user && (
          <div className="flex items-center gap-3 rounded-2xl bg-surface-2 p-3">
            <Avatar name={`${user.firstName} ${user.lastName}`} className="size-10 text-sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold">{user.firstName}</p>
              <p className="truncate text-xs text-muted">{user.email}</p>
            </div>
            <button onClick={() => void logout()} className="grid size-9 place-items-center rounded-full text-muted hover:bg-surface hover:text-ink" aria-label={t('common.logout')}>
              <LogOut className="size-4.5" />
            </button>
          </div>
        )}
      </aside>

      <div className="flex min-h-dvh flex-col">
        {/* Mobile header */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line/50 bg-bg/75 px-5 pb-3 pt-[max(env(safe-area-inset-top),0.75rem)] backdrop-blur-xl lg:hidden">
          <Wordmark className="[&_svg]:size-8 [&_span]:text-lg" />
          {user && <Avatar name={`${user.firstName} ${user.lastName}`} className="size-9 rounded-xl text-xs" />}
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-32 pt-6 sm:px-8 lg:pb-12 lg:pt-10">
          <AnimatePresence mode="wait">
            <motion.div key={location.pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}>
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Mobile bottom navigation */}
        <nav aria-label={t('nav.menu')} className="fixed inset-x-3 bottom-3 z-40 lg:hidden">
          <ul className="flex items-center justify-around rounded-[1.75rem] border border-line/60 bg-surface/85 px-2 py-2 pb-safe shadow-2xl shadow-primary/10 backdrop-blur-xl">
            {items.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  aria-label={item.label}
                  className={({ isActive }) =>
                    cn(
                      'flex flex-col items-center gap-0.5 rounded-2xl px-3 py-1.5 text-[11px] font-semibold transition',
                      item.primary
                        ? 'size-14 -translate-y-4 justify-center rounded-full bg-brand-gradient px-0 text-white shadow-lg shadow-brand/30'
                        : isActive
                          ? 'text-primary'
                          : 'text-muted',
                    )
                  }
                >
                  <item.icon className={item.primary ? 'size-7' : 'size-5.5'} />
                  {!item.primary && <span>{item.label}</span>}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}
