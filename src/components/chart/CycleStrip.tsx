import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../lib/cn';
import { formatDate } from '../../lib/dates';
import type { Cycle } from '../../lib/types';
import { Stamp } from './Stamp';

interface CycleStripProps {
  cycle: Cycle;
  onSelectDay?: (date: string) => void;
  selectedDate?: string | null;
  highlightDates?: Set<string>;
}

/** Classic Billings chart row: one stamp per day with the cycle day and date. */
export function CycleStrip({ cycle, onSelectDay, selectedDate, highlightDates }: CycleStripProps) {
  const { i18n } = useTranslation();
  const ref = useRef<HTMLOListElement>(null);

  useEffect(() => {
    if (cycle.isCurrent && ref.current) ref.current.scrollLeft = ref.current.scrollWidth;
  }, [cycle.isCurrent, cycle.length]);

  return (
    <ol ref={ref} className="scrollbar-none -mx-1 flex gap-0.5 overflow-x-auto px-1 pb-1 pt-2">
      {cycle.days.map((d) => {
        const content = (
          <>
            <span className="text-[11px] font-bold text-muted">{d.dayOfCycle}</span>
            <Stamp stamp={d.stamp} symbol={d.symbol} size="sm" isPeak={d.isPeak} peakCount={d.peakCount} changeCount={d.changeCount} intercourse={d.observation?.intercourse} />
            <span className="text-[11px] text-muted">{formatDate(d.date, 'd', i18n.language)}</span>
            {highlightDates?.has(d.date) && <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />}
          </>
        );
        const label = `${formatDate(d.date, 'PPPP', i18n.language)}`;
        return (
          <li key={d.date} className="shrink-0">
            {onSelectDay ? (
              <button
                type="button"
                onClick={() => onSelectDay(d.date)}
                aria-label={label}
                aria-pressed={selectedDate === d.date || undefined}
                className={cn(
                  'flex min-w-11 cursor-pointer flex-col items-center gap-1 rounded-xl py-1 transition hover:bg-ink/[0.05]',
                  selectedDate === d.date && 'bg-primary-soft ring-2 ring-primary',
                )}
              >
                {content}
              </button>
            ) : (
              <div className="flex min-w-11 flex-col items-center gap-1 py-1">{content}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
