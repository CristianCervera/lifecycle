import { MessageCircleHeart } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { formatDate } from '../lib/dates';
import type { FeedbackItem } from '../lib/types';
import { Badge } from './ui/Card';

interface FeedbackListProps {
  items: FeedbackItem[];
  onMarkRead?: (id: string) => void;
  showReadState?: boolean;
}

export function FeedbackList({ items, onMarkRead, showReadState }: FeedbackListProps) {
  const { t, i18n } = useTranslation();
  return (
    <ul className="flex flex-col gap-3">
      {items.map((f) => (
        <li key={f.id} className="flex gap-3 rounded-[1.35rem] bg-ink/[0.04] p-4 dark:bg-white/[0.05]">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
            <MessageCircleHeart className="size-4.5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex flex-wrap items-center gap-2 text-xs text-muted">
              <span className="font-semibold text-ink">{f.author ? `${f.author.firstName} ${f.author.lastName}`.trim() : '—'}</span>
              <span>{formatDate(f.createdAt.slice(0, 10), 'PP', i18n.language)}</span>
              {f.date && <Badge tone="primary">{t('admin.feedbackAboutDay', { date: formatDate(f.date, 'd MMM', i18n.language) })}</Badge>}
              {showReadState && <Badge tone={f.readAt ? 'success' : 'neutral'}>{f.readAt ? t('admin.read') : t('admin.unread')}</Badge>}
            </div>
            <p className="whitespace-pre-line text-sm leading-relaxed">{f.body}</p>
            {onMarkRead && !f.readAt && (
              <button onClick={() => onMarkRead(f.id)} className="-mb-2 -ml-2 mt-1 inline-flex min-h-11 items-center rounded-full px-2 text-xs font-bold text-primary hover:underline">
                {t('today.markRead')}
              </button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
