import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../lib/cn';
import { dateLocale, formatDate, shiftIso, toIso } from '../../lib/dates';
import type { Stamp as StampType } from '../../lib/types';

export interface DayMark {
  stamp: StampType;
  isPeak: boolean;
  peakCount: number | null;
}

interface MonthCalendarProps {
  /** Selected day (YYYY-MM-DD). */
  value: string;
  onSelect: (date: string) => void;
  /** Last selectable day (usually today). */
  max?: string;
  /** First selectable day (e.g. today when scheduling). */
  min?: string;
  /** Recorded days, coloured with their stamp. */
  marks?: Map<string, DayMark>;
  /** Days with appointments (dot + label). */
  busy?: Set<string>;
}

const stampDot: Record<StampType, string> = {
  RED: 'bg-stamp-red',
  SPOTTING: 'border-2 border-stamp-red bg-stamp-white',
  GREEN: 'bg-stamp-green',
  WHITE: 'border-2 border-stamp-white-line bg-stamp-white',
  YELLOW: 'border border-stamp-yellow-line bg-stamp-yellow',
  NONE: '',
};

/** Month grid to pick a day. Arrow keys move the focus (←→ day, ↑↓ week). */
export function MonthCalendar({ value, onSelect, max, min, marks, busy }: MonthCalendarProps) {
  const { t, i18n } = useTranslation();
  const locale = dateLocale(i18n.language);
  const [month, setMonth] = useState(() => startOfMonth(parseISO(value)));
  const [picking, setPicking] = useState(false);
  const [focusDate, setFocusDate] = useState(value);
  const gridRef = useRef<HTMLDivElement>(null);
  const maxMonth = max ? startOfMonth(parseISO(max)) : null;
  const minMonth = min ? startOfMonth(parseISO(min)) : null;
  const today = toIso(new Date());

  const days = useMemo(() => {
    const weekStartsOn = (locale.options?.weekStartsOn ?? 1) as 0 | 1;
    return eachDayOfInterval({
      start: startOfWeek(startOfMonth(month), { weekStartsOn }),
      end: endOfWeek(endOfMonth(month), { weekStartsOn }),
    });
  }, [month, locale]);

  // Keep keyboard focus on the focused day when it changes month.
  useEffect(() => {
    const el = gridRef.current?.querySelector<HTMLButtonElement>(`[data-date="${focusDate}"]`);
    if (el && gridRef.current?.contains(document.activeElement)) el.focus();
  }, [focusDate, month]);

  const moveFocus = (delta: number) => {
    let next = shiftIso(focusDate, delta);
    if (max && next > max) next = max;
    if (min && next < min) next = min;
    setFocusDate(next);
    const nextMonth = startOfMonth(parseISO(next));
    if (!isSameMonth(nextMonth, month)) setMonth(nextMonth);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const deltas: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (e.key in deltas) {
      e.preventDefault();
      moveFocus(deltas[e.key]!);
    }
  };

  const title = format(month, 'LLLL yyyy', { locale });
  const canNext = !maxMonth || month < maxMonth;
  const canPrev = !minMonth || month > minMonth;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setMonth((m) => addMonths(m, -1))}
          disabled={!canPrev}
          className="glass-clear grid size-11 place-items-center rounded-full active:scale-105 disabled:opacity-30"
          aria-label={t('calendar.prevMonth')}
        >
          <ChevronLeft className="size-5" />
        </button>
        <button
          type="button"
          onClick={() => setPicking((p) => !p)}
          aria-expanded={picking}
          className="min-h-11 rounded-full px-4 font-display text-xl font-bold capitalize hover:bg-ink/5"
        >
          {title}
        </button>
        <button
          type="button"
          onClick={() => setMonth((m) => addMonths(m, 1))}
          disabled={!canNext}
          className="glass-clear grid size-11 place-items-center rounded-full active:scale-105 disabled:opacity-30"
          aria-label={t('calendar.nextMonth')}
        >
          <ChevronRight className="size-5" />
        </button>
      </div>

      {picking ? (
        <MonthYearPicker
          month={month}
          max={maxMonth}
          min={minMonth}
          onPick={(m) => {
            setMonth(m);
            setPicking(false);
          }}
        />
      ) : (
        <div ref={gridRef} role="grid" aria-label={title} onKeyDown={onKeyDown}>
          <div role="row" className="mb-1 grid grid-cols-7">
            {days.slice(0, 7).map((d) => (
              <span key={d.toISOString()} role="columnheader" aria-label={format(d, 'EEEE', { locale })} className="text-center text-[11px] font-bold uppercase text-muted">
                {format(d, 'EEEEEE', { locale })}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-y-1">
            {days.map((d) => {
              const iso = toIso(d);
              const inMonth = isSameMonth(d, month);
              const outOfRange = (!!max && iso > max) || (!!min && iso < min);
              const selected = iso === value;
              const isToday = iso === (max && max < today ? max : today);
              const mark = marks?.get(iso);
              const hasBusy = busy?.has(iso);
              const label = [
                formatDate(iso, 'PPPP', i18n.language),
                marks ? (mark ? t(`stamps.${mark.stamp}.label`) : t('calendar.notRecorded')) : null,
                mark?.isPeak ? t('stamps.peak') : null,
                hasBusy ? t('appointments.busyDay') : null,
              ]
                .filter(Boolean)
                .join(' · ');
              return (
                <div key={iso} role="gridcell" className="flex justify-center">
                  <button
                    type="button"
                    data-date={iso}
                    disabled={outOfRange}
                    tabIndex={iso === focusDate ? 0 : -1}
                    onClick={() => onSelect(iso)}
                    onFocus={() => setFocusDate(iso)}
                    aria-label={label}
                    aria-pressed={selected}
                    aria-current={isToday ? 'date' : undefined}
                    className={cn(
                      'relative flex size-11 flex-col items-center justify-center gap-0.5 rounded-full text-sm font-semibold transition active:scale-105 disabled:cursor-default disabled:opacity-25',
                      !inMonth && 'text-muted/60',
                      selected ? 'glass-tint' : 'hover:bg-ink/5',
                      isToday && !selected && 'ring-2 ring-primary',
                    )}
                  >
                    <span className="leading-none">{format(d, 'd')}</span>
                    <span
                      aria-hidden="true"
                      className={cn('size-2 rounded-full', mark ? stampDot[mark.stamp] : hasBusy ? 'bg-accent' : 'bg-transparent', mark?.isPeak && 'ring-2 ring-accent ring-offset-1 ring-offset-transparent')}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function MonthYearPicker({ month, max, min, onPick }: { month: Date; max: Date | null; min: Date | null; onPick: (m: Date) => void }) {
  const { t, i18n } = useTranslation();
  const locale = dateLocale(i18n.language);
  const [year, setYear] = useState(month.getFullYear());
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => setYear((y) => y - 1)}
          disabled={!!min && year <= min.getFullYear()}
          className="glass-clear grid size-11 place-items-center rounded-full disabled:opacity-30"
          aria-label={t('calendar.prevYear')}
        >
          <ChevronLeft className="size-5" />
        </button>
        <span className="min-w-16 text-center font-display text-lg font-bold">{year}</span>
        <button
          type="button"
          onClick={() => setYear((y) => y + 1)}
          disabled={!!max && year >= max.getFullYear()}
          className="glass-clear grid size-11 place-items-center rounded-full disabled:opacity-30"
          aria-label={t('calendar.nextYear')}
        >
          <ChevronRight className="size-5" />
        </button>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {Array.from({ length: 12 }, (_, i) => new Date(year, i, 1)).map((m) => (
          <button
            key={m.toISOString()}
            type="button"
            disabled={(!!max && m > max) || (!!min && m < min)}
            onClick={() => onPick(m)}
            aria-pressed={isSameMonth(m, month)}
            className={cn('min-h-11 rounded-full text-sm font-semibold capitalize disabled:opacity-30', isSameMonth(m, month) ? 'glass-tint' : 'glass-clear')}
          >
            {format(m, 'LLLL', { locale })}
          </button>
        ))}
      </div>
    </div>
  );
}
