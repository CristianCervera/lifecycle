import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronUp, LogOut, Settings, UserRound } from 'lucide-react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../auth/AuthProvider';
import { cn } from '../../lib/cn';
import { Avatar } from '../ui/Card';

/**
 * Account menu: profile, settings and sign out.
 * `avatar`: round button (top right on mobile). `card`: the user card at the bottom of the desktop sidebar (opens upwards).
 */
export function AccountMenu({ className, variant = 'avatar' }: { className?: string; variant?: 'avatar' | 'card' }) {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const menuId = useId();

  // Close on click outside
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  // Focus the first option when it opens
  useEffect(() => {
    if (open) items.current[0]?.focus();
  }, [open]);

  if (!user) return null;
  const fullName = `${user.firstName} ${user.lastName}`.trim();

  const close = (focusButton = true) => {
    setOpen(false);
    if (focusButton) button.current?.focus();
  };

  const onMenuKey = (e: KeyboardEvent) => {
    const list = items.current.filter(Boolean) as HTMLButtonElement[];
    const i = list.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next = (i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length;
      list[next]?.focus();
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      list[e.key === 'Home' ? 0 : list.length - 1]?.focus();
    } else if (e.key === 'Tab') {
      setOpen(false);
    }
  };

  const options = [
    {
      key: 'profile',
      label: t('accountMenu.profile'),
      icon: UserRound,
      onSelect: () => {
        close(false);
        navigate('/profile');
      },
    },
    {
      key: 'settings',
      label: t('nav.settings'),
      icon: Settings,
      onSelect: () => {
        close(false);
        navigate('/settings');
      },
    },
    {
      key: 'logout',
      label: t('common.logout'),
      icon: LogOut,
      danger: true,
      onSelect: () => {
        close(false);
        void logout();
      },
    },
  ];

  return (
    <div ref={root} className={cn('relative', className)}>
      <button
        ref={button}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={t('accountMenu.open', { name: fullName })}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setOpen(true);
          }
        }}
        className={
          variant === 'card'
            ? 'glass-clear flex w-full items-center gap-3 rounded-[1.5rem] p-2.5 text-left transition hover:bg-primary-soft/60 active:scale-[0.98]'
            : 'glass-clear grid size-11 place-items-center rounded-full transition active:scale-95'
        }
      >
        {variant === 'card' ? (
          <>
            <Avatar name={fullName} src={user.avatarPath} className="size-10 rounded-full text-sm" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold">{user.firstName}</span>
              <span className="block truncate text-xs text-muted">{user.email}</span>
            </span>
            <ChevronUp className={cn('mr-1 size-4.5 text-muted transition-transform', !open && 'rotate-180')} aria-hidden="true" />
          </>
        ) : (
          <Avatar name={fullName} src={user.avatarPath} className="size-9 rounded-full text-xs" />
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id={menuId}
            role="menu"
            aria-label={t('accountMenu.label')}
            onKeyDown={onMenuKey}
            initial={{ opacity: 0, scale: 0.92, y: variant === 'card' ? 6 : -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: variant === 'card' ? 6 : -6 }}
            transition={{ type: 'spring', stiffness: 520, damping: 34 }}
            style={{ transformOrigin: variant === 'card' ? 'bottom left' : 'top right' }}
            className={cn(
              'glass-strong absolute z-50 rounded-[1.5rem] p-2',
              variant === 'card' ? 'bottom-[calc(100%+0.5rem)] left-0 w-full' : 'right-0 top-[calc(100%+0.5rem)] w-64',
            )}
          >
            <div className="flex items-center gap-3 px-3 pb-3 pt-2" aria-hidden="true">
              <Avatar name={fullName} src={user.avatarPath} className="size-10 rounded-full text-sm" />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{fullName}</p>
                <p className="truncate text-xs text-muted">{user.email}</p>
              </div>
            </div>
            <div className="mx-2 mb-1 h-px bg-[var(--glass-edge)]" />
            {options.map((o, i) => (
              <button
                key={o.key}
                ref={(el) => {
                  items.current[i] = el;
                }}
                type="button"
                role="menuitem"
                tabIndex={-1}
                onClick={o.onSelect}
                className={cn(
                  'flex min-h-11 w-full items-center gap-3 rounded-full px-3 text-left text-[15px] font-semibold outline-none transition-colors hover:bg-primary-soft focus-visible:bg-primary-soft',
                  o.danger ? 'text-accent' : 'text-ink',
                )}
              >
                <o.icon className="size-4.5" aria-hidden="true" />
                {o.label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
