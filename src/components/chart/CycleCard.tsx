import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDate } from '../../lib/dates';
import type { Cycle } from '../../lib/types';
import { Badge, Card } from '../ui/Card';
import { CycleDetail } from './CycleDetail';
import type { DayNotes } from './DayNoteCell';
import { CycleStrip } from './CycleStrip';

interface CycleCardProps {
  cycle: Cycle;
  onSelectDay?: (date: string) => void;
  selectedDate?: string | null;
  highlightDates?: Set<string>;
  /** Large chart (date, stamp, sensation and appearance per day) instead of the compact strip. */
  large?: boolean;
  /** Shows a «See details / Compact» switch. */
  expandable?: boolean;
  /** Instructor notes row (detailed view). */
  notes?: DayNotes;
}

export function CycleCard({ cycle, onSelectDay, selectedDate, highlightDates, large, expandable, notes }: CycleCardProps) {
  const { t, i18n } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const detailed = large || expanded;
  const range = `${formatDate(cycle.startDate, 'd MMM', i18n.language)} – ${formatDate(cycle.endDate, 'd MMM yyyy', i18n.language)}`;
  return (
    <Card className="p-4 sm:p-5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-display text-lg font-bold">{cycle.isCurrent ? t('chart.current') : t('chart.cycle', { index: cycle.index })}</h3>
          {cycle.isCurrent && <Badge tone="accent">●</Badge>}
          {cycle.incompleteStart && <Badge>{t('chart.incomplete')}</Badge>}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted">{range}</span>
          {expandable && !large && (
            <button
              type="button"
              onClick={() => setExpanded((e) => !e)}
              aria-expanded={expanded}
              className="-my-2 inline-flex min-h-11 items-center rounded-full px-3 text-xs font-bold text-primary hover:bg-ink/5"
            >
              {expanded ? t('chart.compact') : t('chart.seeDetail')}
            </button>
          )}
        </div>
      </div>
      <dl className="mb-1 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        <div className="flex gap-1.5">
          <dt className="text-muted">{t('chart.length')}:</dt>
          <dd className="font-semibold">{t('common.days', { count: cycle.length })}</dd>
        </div>
        {cycle.peakDay && (
          <div className="flex gap-1.5">
            <dt className="text-muted">{t('chart.peakDay')}:</dt>
            <dd className="font-semibold">
              {cycle.peakDay}{' '}
              <span className="font-normal text-muted">({cycle.peakSource === 'MANUAL' ? t('chart.manualPeak') : t('chart.autoPeak')})</span>
            </dd>
          </div>
        )}
        {cycle.postPeakLength !== null && (
          <div className="flex gap-1.5">
            <dt className="text-muted">{t('chart.postPeak')}:</dt>
            <dd className="font-semibold">{t('common.days', { count: cycle.postPeakLength })}</dd>
          </div>
        )}
      </dl>
      {detailed ? (
        <div className="mt-3">
          <CycleDetail cycle={cycle} onSelectDay={onSelectDay} selectedDate={notes ? selectedDate : undefined} highlightDates={highlightDates} notes={notes} />
        </div>
      ) : (
        <CycleStrip cycle={cycle} onSelectDay={onSelectDay} selectedDate={selectedDate} highlightDates={highlightDates} />
      )}
    </Card>
  );
}
