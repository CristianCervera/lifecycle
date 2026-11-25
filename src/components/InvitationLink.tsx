import { useState } from 'react';
import { Check, Copy, MailWarning } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from './ui/Button';

/** Shown when the invitation email could not be sent: lets the admin share the link manually. */
export function InvitationLink({ url }: { url: string }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard not available: the link is still selectable */
    }
  };

  return (
    <div role="status" className="flex flex-col gap-3 rounded-2xl bg-accent-soft p-4">
      <p className="flex gap-2 text-sm font-semibold text-accent">
        <MailWarning className="size-5 shrink-0" /> {t('admin.emailFailed')}
      </p>
      <input
        readOnly
        value={url}
        aria-label={t('admin.invitationLink')}
        onFocus={(e) => e.currentTarget.select()}
        className="w-full rounded-xl border border-[var(--glass-edge)] bg-[var(--glass-bg-strong)] px-3 py-2 font-mono text-base sm:text-xs"
      />
      <Button type="button" size="sm" variant="secondary" onClick={() => void copy()} className="self-start">
        {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
        {copied ? t('admin.linkCopied') : t('admin.copyLink')}
      </Button>
    </div>
  );
}
