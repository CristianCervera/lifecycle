import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { CalendarDays, Check, CheckCheck, Send } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '../lib/cn';
import { formatDate, todayIso, shiftIso } from '../lib/dates';
import type { ChatMessage } from '../lib/types';
import { Button } from './ui/Button';

interface ChatThreadProps {
  messages: ChatMessage[] | undefined;
  onSend: (body: string) => Promise<unknown> | void;
  sending?: boolean;
  /** Text shown when there are no messages yet. */
  empty: string;
  placeholder: string;
  /** Called when a «about 12 Nov» chip is tapped. */
  onOpenDay?: (date: string) => void;
  /** Extra content above the composer (e.g. the day the next message will refer to). */
  composerTop?: ReactNode;
  /** Height of the scrollable area. */
  className?: string;
}

const time = (iso: string, lng: string) => new Date(iso).toLocaleTimeString(lng, { hour: '2-digit', minute: '2-digit' });

/** Conversation bubbles + composer, used by the user and by the instructor. */
export function ChatThread({ messages, onSend, sending, empty, placeholder, onOpenDay, composerTop, className }: ChatThreadProps) {
  const { t, i18n } = useTranslation();
  const [text, setText] = useState('');
  const scroller = useRef<HTMLDivElement>(null);
  const count = messages?.length ?? 0;

  // Keep the latest message in view
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [count]);

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    await onSend(body);
    setText('');
  };
  // Enter sends on a computer; on touch screens Enter adds a new line
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && window.matchMedia?.('(pointer: fine)').matches) {
      e.preventDefault();
      void submit();
    }
  };

  const dayLabel = (iso: string) => {
    const day = iso.slice(0, 10);
    if (day === todayIso()) return t('common.today');
    if (day === shiftIso(todayIso(), -1)) return t('common.yesterday');
    return formatDate(day, 'EEEE d MMMM', i18n.language);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={scroller} className={cn('flex-1 overflow-y-auto overscroll-contain px-1 py-2', className)} role="log" aria-live="polite" aria-label={t('chat.title')}>
        {count === 0 ? (
          <p className="py-10 text-center text-sm text-muted">{empty}</p>
        ) : (
          <ol className="flex flex-col gap-2">
            {messages!.map((m, i) => {
              const newDay = i === 0 || messages![i - 1]!.createdAt.slice(0, 10) !== m.createdAt.slice(0, 10);
              const author = m.sender ? `${m.sender.firstName} ${m.sender.lastName}`.trim() : t('chat.formerInstructor');
              return (
                <li key={m.id} className="flex flex-col">
                  {newDay && <p className="my-2 text-center text-[11px] font-semibold capitalize text-muted">{dayLabel(m.createdAt)}</p>}
                  <div
                    className={cn(
                      'max-w-[85%] rounded-[1.35rem] px-4 py-2.5 text-[15px] leading-snug',
                      m.mine ? 'glass-tint self-end rounded-br-md' : 'glass-card self-start rounded-bl-md',
                    )}
                  >
                    {!m.mine && <p className="mb-0.5 text-xs font-bold text-primary">{author}</p>}
                    {m.date && (
                      <button
                        type="button"
                        onClick={() => onOpenDay?.(m.date!)}
                        disabled={!onOpenDay}
                        className={cn(
                          '-ml-1 mb-1 inline-flex min-h-8 items-center gap-1 rounded-full px-2 text-xs font-semibold',
                          m.mine ? 'bg-white/20' : 'bg-primary-soft text-primary',
                        )}
                      >
                        <CalendarDays className="size-3.5" aria-hidden="true" />
                        {t('chat.aboutDay', { date: formatDate(m.date, 'd MMM', i18n.language) })}
                      </button>
                    )}
                    <p className="whitespace-pre-line break-words">{m.body}</p>
                    <p className={cn('mt-1 flex items-center justify-end gap-1 text-[11px]', m.mine ? 'text-white/75' : 'text-muted')}>
                      {time(m.createdAt, i18n.language)}
                      {m.mine &&
                        (m.readAt ? (
                          <CheckCheck className="size-3.5" aria-label={t('chat.read')} />
                        ) : (
                          <Check className="size-3.5" aria-label={t('chat.sent')} />
                        ))}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <form onSubmit={(e) => void submit(e)} className="mt-2 flex flex-col gap-2">
        {composerTop}
        <div className="flex items-end gap-2">
          <label className="sr-only" htmlFor="chat-input">
            {placeholder}
          </label>
          <textarea
            id="chat-input"
            rows={1}
            value={text}
            maxLength={2000}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={placeholder}
            className="max-h-32 min-h-11 flex-1 resize-none rounded-[1.35rem] border border-[var(--glass-edge)] bg-[var(--glass-bg-strong)] px-4 py-2.5 text-base leading-snug focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15 sm:text-sm"
            style={{ height: `${Math.min(8, Math.max(1, text.split('\n').length)) * 1.4 + 1.3}rem` }}
          />
          <Button type="submit" size="md" loading={sending} disabled={!text.trim()} aria-label={t('chat.send')} className="size-11 shrink-0 px-0! disabled:bg-none disabled:bg-ink/10 disabled:text-muted disabled:opacity-100">
            <Send className="size-4.5 shrink-0" />
          </Button>
        </div>
      </form>
    </div>
  );
}
