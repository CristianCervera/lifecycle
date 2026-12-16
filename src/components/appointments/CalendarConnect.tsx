import { useState } from 'react';
import { CalendarPlus, Copy, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useCalendarFeed, useResetCalendarFeed } from '../../hooks/queries';
import { Button } from '../ui/Button';
import { Card, SectionTitle } from '../ui/Card';
import { useToast } from '../ui/Toast';

/** Subscribes the phone's calendar (Apple, Google, Outlook) to the private appointments feed. */
export function CalendarConnect() {
  const { t } = useTranslation();
  const toast = useToast();
  const feed = useCalendarFeed();
  const reset = useResetCalendarFeed();
  const [showLink, setShowLink] = useState(false);
  const url = feed.data?.url;
  const webcal = url?.replace(/^https?:\/\//, 'webcal://');

  const copy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      toast(t('calendarFeed.copied'));
    } catch {
      setShowLink(true);
    }
  };

  return (
    <Card className="flex flex-col gap-4">
      <SectionTitle>{t('calendarFeed.title')}</SectionTitle>
      <p className="text-sm text-muted">{t('calendarFeed.text')}</p>
      <div className="flex flex-wrap gap-2">
        <a
          href={webcal}
          aria-disabled={!webcal}
          className="glass-tint inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold aria-disabled:pointer-events-none aria-disabled:opacity-50"
        >
          <CalendarPlus className="size-4" /> {t('calendarFeed.apple')}
        </a>
        <a
          href={webcal ? `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}` : undefined}
          target="_blank"
          rel="noreferrer"
          aria-disabled={!webcal}
          className="glass-clear inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold aria-disabled:pointer-events-none aria-disabled:opacity-50"
        >
          <CalendarPlus className="size-4" /> {t('calendarFeed.google')}
        </a>
        <Button variant="secondary" onClick={() => void copy()} disabled={!url}>
          <Copy className="size-4" /> {t('calendarFeed.copy')}
        </Button>
      </div>
      {showLink && url && <input readOnly value={url} aria-label={t('calendarFeed.link')} onFocus={(e) => e.target.select()} className="rounded-xl bg-ink/[0.04] px-3 py-2 font-mono text-xs" />}
      <p className="text-xs text-muted">{t('calendarFeed.privacy')}</p>
      <Button
        variant="ghost"
        size="sm"
        className="self-start"
        loading={reset.isPending}
        onClick={() => {
          if (window.confirm(t('calendarFeed.resetConfirm'))) reset.mutate(undefined, { onSuccess: () => toast(t('calendarFeed.resetDone')) });
        }}
      >
        <RefreshCw className="size-4" /> {t('calendarFeed.reset')}
      </Button>
    </Card>
  );
}
