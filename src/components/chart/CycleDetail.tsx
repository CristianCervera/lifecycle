import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../lib/cn';
import { formatDate } from '../../lib/dates';
import type { Cycle, CycleDay } from '../../lib/types';
import { DayNoteCell, type DayNotes } from './DayNoteCell';
import { Stamp, symbolLabel } from './Stamp';

/** Height of each row, shared by the sticky labels and the day columns so they line up. */
const ROW = {
  head: 'h-14',
  stamp: 'h-24',
  text: 'h-[5.5rem]',
  userNote: 'h-24',
  note: 'h-36',
};

interface CycleDetailProps {
  cycle: Cycle;
  onSelectDay?: (date: string) => void;
  selectedDate?: string | null;
  /** Days with something to point out (e.g. messages about them). */
  highlightDates?: Set<string>;
  /** Adds a row of boxes where the instructor writes a note for each day. */
  notes?: DayNotes;
}

/**
 * Large chart of one cycle, like the classic Billings chart:
 * one column per day with its date, the stamp (colour + symbol), the sensation and the appearance.
 */
export function CycleDetail({ cycle, onSelectDay, selectedDate, highlightDates, notes }: CycleDetailProps) {
  const { t, i18n } = useTranslation();
  const scroller = useRef<HTMLDivElement>(null);

  // Open on the latest day (today in the current cycle)
  useEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth;
  }, [cycle.startDate, cycle.length]);

  const sensationOf = (d: CycleDay) => {
    const o = d.observation;
    if (!o) return null;
    return o.sensationText?.trim() || t(`observation.sensation.${o.sensation}.title`);
  };
  const appearanceOf = (d: CycleDay) => {
    const o = d.observation;
    if (!o) return null;
    return o.mucusText?.trim() || t(`observation.mucus.${o.mucus}.title`);
  };
  const notesOf = (d: CycleDay) => d.observation?.notes?.trim() || null;
  // In the instructor's view the user's notes are labelled "hers"; the instructor's own row comes after.
  const userNotesLabel = notes ? t('chart.herNotesRow') : t('chart.notesRow');

  return (
    <div className="flex">
      {/* Row labels, fixed while scrolling horizontally */}
      <div className="z-10 flex w-16 shrink-0 flex-col border-r border-ink/10 pr-2 text-[11px] font-bold uppercase tracking-wide text-muted sm:w-24" aria-hidden="true">
        <span className={cn(ROW.head, 'flex items-end pb-1')}>{t('chart.dayRow')}</span>
        <span className={cn(ROW.stamp, 'flex items-center')}>{t('chart.stampRow')}</span>
        <span className={cn(ROW.text, 'flex items-start pt-2')}>{t('observation.sensation.label')}</span>
        <span className={cn(ROW.text, 'flex items-start pt-2')}>{t('observation.mucus.label')}</span>
        <span className={cn(ROW.userNote, 'flex items-start pt-2')}>{userNotesLabel}</span>
        {notes && <span className={cn(ROW.note, 'mt-1 flex items-start border-t border-ink/10 pt-2')}>{t('notes.row')}</span>}
      </div>

      <div ref={scroller} className="scrollbar-none -mr-2 flex-1 overflow-x-auto pr-2" role="list" aria-label={t('chart.detailLabel')}>
        <div className="flex w-max gap-1.5 pl-2">
          {cycle.days.map((d) => {
            const sensation = sensationOf(d);
            const appearance = appearanceOf(d);
            const dayNotes = notesOf(d);
            const label = [
              formatDate(d.date, 'PPPP', i18n.language),
              `${t('chart.dayRow')} ${d.dayOfCycle}`,
              d.symbol ? symbolLabel(t, d.symbol) : t('stamps.NONE.label'),
              sensation && `${t('observation.sensation.label')}: ${sensation}`,
              appearance && `${t('observation.mucus.label')}: ${appearance}`,
              dayNotes && `${userNotesLabel}: ${dayNotes}`,
            ]
              .filter(Boolean)
              .join(' · ');
            const content = (
              <>
                <span className={cn(ROW.head, 'flex flex-col items-center justify-end pb-1 leading-tight')}>
                  <span className="text-[11px] capitalize text-muted">{formatDate(d.date, 'EEE d MMM', i18n.language)}</span>
                  <span className="flex items-center gap-1 font-display text-lg font-bold">
                    {d.dayOfCycle}
                    {highlightDates?.has(d.date) && <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />}
                  </span>
                </span>
                <span className={cn(ROW.stamp, 'flex items-center justify-center')}>
                  <Stamp
                    stamp={d.stamp}
                    symbol={d.symbol}
                    isPeak={d.isPeak}
                    peakCount={d.peakCount}
                    changeCount={d.changeCount}
                    intercourse={d.observation?.intercourse}
                    size="lg"
                    decorative
                  />
                </span>
                <span className={cn(ROW.text, 'line-clamp-4 border-t border-ink/10 px-1 pt-2 text-left text-xs leading-snug')}>
                  {sensation ?? <span className="text-muted">—</span>}
                </span>
                <span className={cn(ROW.text, 'line-clamp-4 border-t border-ink/10 px-1 pt-2 text-left text-xs leading-snug')}>
                  {appearance ?? <span className="text-muted">—</span>}
                </span>
                <span className={cn(ROW.userNote, 'border-t border-ink/10 px-1 pt-2 text-left')} title={dayNotes ?? undefined}>
                  {dayNotes ? (
                    <span className="line-clamp-4 rounded-lg bg-stamp-yellow/25 px-1.5 py-1 text-xs italic leading-snug">{dayNotes}</span>
                  ) : (
                    <span className="text-xs text-muted">—</span>
                  )}
                </span>
              </>
            );
            const today = cycle.isCurrent && d.date === cycle.endDate;
            const selected = selectedDate === d.date;
            return (
              <div key={d.date} role="listitem" className="w-[5.75rem] shrink-0 sm:w-28">
                {onSelectDay ? (
                  <button
                    type="button"
                    onClick={() => onSelectDay(d.date)}
                    aria-label={label}
                    aria-current={today ? 'date' : undefined}
                    aria-pressed={selectedDate !== undefined ? selected : undefined}
                    className={cn(
                      'flex w-full cursor-pointer flex-col rounded-2xl transition hover:bg-ink/[0.04] active:scale-[0.98]',
                      (selectedDate !== undefined ? selected : today) && 'bg-primary-soft ring-2 ring-primary',
                    )}
                  >
                    {content}
                  </button>
                ) : (
                  <div aria-label={label} className="flex flex-col">
                    {content}
                  </div>
                )}
                {notes && <DayNoteCell date={d.date} label={formatDate(d.date, 'PPPP', i18n.language)} notes={notes} className={cn(ROW.note, 'mt-1 border-t border-ink/10 pt-2')} />}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
