import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { LogOut, UserRound } from 'lucide-react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../auth/AuthProvider';
import { cn } from '../../lib/cn';
import { Avatar } from '../ui/Card';

/** Avatar button (top right) that opens the account menu: profile and sign out. */
export function AccountMenu({ className }: { className?: string }) {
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
        className="glass-clear grid size-11 place-items-center rounded-full transition active:scale-95"
      >
        <Avatar name={fullName} src={user.avatarPath} className="size-9 rounded-full text-xs" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id={menuId}
            role="menu"
            aria-label={t('accountMenu.label')}
            onKeyDown={onMenuKey}
            initial={{ opacity: 0, scale: 0.92, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: -6 }}
            transition={{ type: 'spring', stiffness: 520, damping: 34 }}
            style={{ transformOrigin: 'top right' }}
            className="glass-strong absolute right-0 top-[calc(100%+0.5rem)] z-50 w-64 rounded-[1.5rem] p-2"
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
