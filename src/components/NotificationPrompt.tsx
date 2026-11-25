import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BellRing, Share, SquarePlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth/AuthProvider';
import { api } from '../lib/api';
import { currentSubscription, DEFAULT_REMINDER_TIME, enableDailyReminder, pushSupport } from '../lib/push';
import { Button } from './ui/Button';
import { Dialog } from './ui/Dialog';
import { useToast } from './ui/Toast';

const storageKey = (userId: string) => `lc-notif-prompt:${userId}`;

function alreadyAsked(userId: string) {
  try {
    return localStorage.getItem(storageKey(userId)) !== null;
  } catch {
    return false;
  }
}
function markAsked(userId: string) {
  try {
    localStorage.setItem(storageKey(userId), new Date().toISOString());
  } catch {
    /* storage unavailable: the prompt may show again, which is harmless */
  }
}

/**
 * First time a user opens the app on a device: offer the nightly reminder at 20:00.
 * The system permission prompt is shown only after tapping «Allow» (browsers require a tap).
 */
export function NotificationPrompt() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const support = pushSupport();
  const eligible = user?.role === 'USER' && !alreadyAsked(user.id) && support !== 'unsupported';
  const reminders = useQuery({
    queryKey: ['reminders'],
    queryFn: () => api.get<{ enabled: boolean; time: string }>('/reminders'),
    enabled: eligible,
  });

  useEffect(() => {
    if (!eligible || !user || !reminders.data) return;
    let cancelled = false;
    void (async () => {
      if (support === 'supported') {
        if (Notification.permission === 'denied') return markAsked(user.id);
        // Already on for this device: nothing to ask.
        if (reminders.data.enabled && Notification.permission === 'granted' && (await currentSubscription())) return markAsked(user.id);
      }
      // Let the first screen appear before asking.
      setTimeout(() => !cancelled && setOpen(true), 900);
    })();
    return () => {
      cancelled = true;
    };
  }, [eligible, user, reminders.data, support]);

  if (!user || !eligible) return null;

  const close = () => {
    markAsked(user.id);
    setOpen(false);
  };

  const allow = async () => {
    setBusy(true);
    try {
      const permission = await enableDailyReminder(DEFAULT_REMINDER_TIME);
      await qc.invalidateQueries({ queryKey: ['reminders'] });
      toast(permission === 'granted' ? t('notifPrompt.enabled', { time: DEFAULT_REMINDER_TIME }) : t('notifPrompt.denied'), permission === 'granted' ? 'success' : 'error');
    } catch {
      toast(t('reminders.noServiceWorker'), 'error');
    } finally {
      setBusy(false);
      close();
    }
  };

  return (
    <Dialog open={open} onClose={close} title={t('notifPrompt.title')}>
      <div className="flex flex-col gap-5">
        <div className="flex items-start gap-4">
          <span className="glass-tint grid size-14 shrink-0 place-items-center rounded-full">
            <BellRing className="size-7" />
          </span>
          <p className="text-[15px] leading-relaxed text-muted">{t('notifPrompt.text', { time: DEFAULT_REMINDER_TIME })}</p>
        </div>

        {support === 'ios-needs-install' ? (
          <>
            <div className="rounded-[1.25rem] bg-primary-soft p-4 text-sm">
              <p className="mb-2 font-semibold">{t('reminders.iosTitle')}</p>
              <ol className="flex flex-col gap-1.5">
                <li className="flex items-center gap-2">
                  1. {t('reminders.iosStep1')} <Share className="size-4 text-primary" aria-hidden="true" />
                </li>
                <li className="flex items-center gap-2">
                  2. {t('reminders.iosStep2')} <SquarePlus className="size-4 text-primary" aria-hidden="true" />
                </li>
                <li>3. {t('reminders.iosStep3')}</li>
              </ol>
            </div>
            <Button onClick={close} className="self-end">
              {t('notifPrompt.gotIt')}
            </Button>
          </>
        ) : (
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={close}>
              {t('notifPrompt.later')}
            </Button>
            <Button onClick={() => void allow()} loading={busy}>
              <BellRing className="size-4" /> {t('notifPrompt.allow')}
            </Button>
          </div>
        )}
        <p className="text-xs text-muted">{t('notifPrompt.settingsHint')}</p>
      </div>
    </Dialog>
  );
}
