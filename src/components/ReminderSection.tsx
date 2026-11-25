import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BellRing, Share, SquarePlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useErrorMessage } from '../hooks/useErrorMessage';
import { api } from '../lib/api';
import { currentSubscription, pushSupport, subscribeThisDevice } from '../lib/push';
import { Button } from './ui/Button';
import { Card, SectionTitle } from './ui/Card';
import { Toggle } from './ui/Choice';
import { TextField } from './ui/Field';
import { useToast } from './ui/Toast';

interface ReminderSettings {
  enabled: boolean;
  time: string;
  timeZone: string;
  devices: number;
}

const timeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Madrid';

/** Daily reminder with push notifications (Settings → users only). */
export function ReminderSection() {
  const { t } = useTranslation();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const qc = useQueryClient();
  const support = pushSupport();
  const settings = useQuery({ queryKey: ['reminders'], queryFn: () => api.get<ReminderSettings>('/reminders') });
  const [deviceOn, setDeviceOn] = useState<boolean | null>(null);
  const [permission, setPermission] = useState<NotificationPermission | 'n/a'>(() => ('Notification' in window ? Notification.permission : 'n/a'));
  const [time, setTime] = useState('21:00');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (settings.data) setTime(settings.data.time);
  }, [settings.data]);
  useEffect(() => {
    if (support === 'supported') void currentSubscription().then((s) => setDeviceOn(!!s));
  }, [support]);

  const save = useMutation({
    mutationFn: (data: { enabled: boolean; time: string }) => api.put<ReminderSettings>('/reminders', { ...data, timeZone: timeZone() }),
    onSuccess: (data) => qc.setQueryData(['reminders'], data),
    onError: (err) => toast(errorMessage(err)!, 'error'),
  });
  const test = useMutation({
    mutationFn: () => api.post<{ delivered: number }>('/reminders/test'),
    onSuccess: ({ delivered }) => toast(delivered > 0 ? t('reminders.testSent') : t('reminders.noDevices'), delivered > 0 ? 'success' : 'error'),
  });

  /** Registers this device (permission prompt) — must be called from a tap. */
  const enableDevice = async () => {
    setBusy(true);
    try {
      const result = await subscribeThisDevice();
      setPermission(result);
      if (result !== 'granted') return false;
      setDeviceOn(true);
      await qc.invalidateQueries({ queryKey: ['reminders'] });
      return true;
    } catch (err) {
      toast(err instanceof Error && err.message === 'NO_SERVICE_WORKER' ? t('reminders.noServiceWorker') : errorMessage(err)!, 'error');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (on: boolean) => {
    if (on && !deviceOn && !(await enableDevice())) return;
    save.mutate({ enabled: on, time }, { onSuccess: () => toast(on ? t('reminders.enabled', { time }) : t('reminders.disabled')) });
  };

  const enabled = settings.data?.enabled ?? false;
  const blocked = support !== 'supported' || permission === 'denied';

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <span className="glass-tint grid size-10 shrink-0 place-items-center rounded-full">
          <BellRing className="size-5" />
        </span>
        <div>
          <SectionTitle>{t('reminders.title')}</SectionTitle>
          <p className="text-sm text-muted">{t('reminders.subtitle')}</p>
        </div>
      </div>

      {support === 'ios-needs-install' && (
        <div className="rounded-[1.25rem] bg-primary-soft p-4 text-sm text-ink">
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
      )}
      {support === 'unsupported' && <p className="rounded-[1.25rem] bg-ink/[0.04] p-4 text-sm text-muted">{t('reminders.unsupported')}</p>}
      {support === 'supported' && permission === 'denied' && (
        <p role="alert" className="rounded-[1.25rem] bg-accent-soft p-4 text-sm font-semibold text-accent">
          {t('reminders.denied')}
        </p>
      )}

      <div className={blocked ? 'pointer-events-none opacity-50' : undefined} aria-disabled={blocked || undefined}>
        <Toggle label={t('reminders.toggle')} hint={t('reminders.hint')} checked={enabled} onChange={(v) => void toggle(v)} icon={<BellRing className="size-5" />} />
      </div>

      {enabled && !blocked && (
        <div className="flex flex-col gap-4">
          <TextField
            label={t('reminders.time')}
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            onBlur={() => settings.data && time !== settings.data.time && save.mutate({ enabled: true, time }, { onSuccess: () => toast(t('reminders.enabled', { time })) })}
            hint={t('reminders.timeHint', { timeZone: timeZone() })}
            className="max-w-48"
          />
          {deviceOn === false && (
            <div className="flex flex-col gap-2 rounded-[1.25rem] bg-ink/[0.04] p-4">
              <p className="text-sm text-muted">{t('reminders.thisDeviceOff')}</p>
              <Button variant="soft" size="sm" onClick={() => void enableDevice()} loading={busy} className="self-start">
                {t('reminders.enableHere')}
              </Button>
            </div>
          )}
          <Button variant="secondary" size="sm" onClick={() => test.mutate()} loading={test.isPending} className="self-start">
            {t('reminders.test')}
          </Button>
        </div>
      )}
    </Card>
  );
}
