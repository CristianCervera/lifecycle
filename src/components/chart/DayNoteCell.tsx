import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../lib/cn';

export interface DayNotes {
  get: (date: string) => string | undefined;
  save: (date: string, body: string) => Promise<unknown>;
}

/** Box under a day of the chart where the instructor writes their own note (saved when leaving the box). */
export function DayNoteCell({ date, label, notes, className }: { date: string; label: string; notes: DayNotes; className?: string }) {
  const { t } = useTranslation();
  const saved = notes.get(date) ?? '';
  const [value, setValue] = useState(saved);
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  useEffect(() => setValue(saved), [saved]);

  const commit = async () => {
    if (value.trim() === saved.trim()) return;
    setState('saving');
    try {
      await notes.save(date, value);
      setState('saved');
      setTimeout(() => setState((s) => (s === 'saved' ? 'idle' : s)), 1500);
    } catch {
      setState('error');
    }
  };

  return (
    <div className={cn('relative', className)}>
      <textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={() => void commit()}
        maxLength={2000}
        aria-label={t('notes.cellLabel', { date: label })}
        placeholder="+"
        className={cn(
          'size-full resize-none rounded-xl border border-dashed border-ink/15 bg-transparent p-1.5 text-xs leading-snug placeholder:text-center placeholder:text-base placeholder:text-muted/60 focus:border-solid focus:border-primary focus:bg-surface focus:outline-none',
          value.trim() && 'border-solid border-stamp-yellow-line/60 bg-stamp-yellow/25',
          state === 'error' && 'border-accent',
        )}
      />
      {state !== 'idle' && (
        <span role="status" className={cn('absolute right-1 bottom-1 text-[10px] font-semibold', state === 'error' ? 'text-accent' : 'text-muted')}>
          {t(`notes.${state}`)}
        </span>
      )}
    </div>
  );
}
