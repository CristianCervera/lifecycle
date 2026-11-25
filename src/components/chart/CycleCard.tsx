import { useTranslation } from 'react-i18next';
import { formatDate } from '../../lib/dates';
import type { Cycle } from '../../lib/types';
import { Badge, Card } from '../ui/Card';
import { CycleStrip } from './CycleStrip';

interface CycleCardProps {
  cycle: Cycle;
  onSelectDay?: (date: string) => void;
  selectedDate?: string | null;
  highlightDates?: Set<string>;
}

export function CycleCard({ cycle, onSelectDay, selectedDate, highlightDates }: CycleCardProps) {
  const { t, i18n } = useTranslation();
  const range = `${formatDate(cycle.startDate, 'd MMM', i18n.language)} – ${formatDate(cycle.endDate, 'd MMM yyyy', i18n.language)}`;
  return (
    <Card className="p-4 sm:p-5">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-display text-lg font-bold">{cycle.isCurrent ? t('chart.current') : t('chart.cycle', { index: cycle.index })}</h3>
          {cycle.isCurrent && <Badge tone="accent">●</Badge>}
          {cycle.incompleteStart && <Badge>{t('chart.incomplete')}</Badge>}
        </div>
        <span className="text-xs text-muted">{range}</span>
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
      <CycleStrip cycle={cycle} onSelectDay={onSelectDay} selectedDate={selectedDate} highlightDates={highlightDates} />
    </Card>
  );
}
