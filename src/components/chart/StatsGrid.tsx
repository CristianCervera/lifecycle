import { useTranslation } from 'react-i18next';
import type { CycleStats } from '../../lib/types';

export function StatsGrid({ stats }: { stats: CycleStats }) {
  const { t } = useTranslation();
  const items = [
    { label: t('chart.averageLength'), value: stats.averageLength, unit: true },
    { label: t('chart.averagePeak'), value: stats.averagePeakDay, unit: false },
    { label: t('chart.completed'), value: stats.completedCycles, unit: false },
    {
      label: t('chart.range'),
      value: stats.shortestLength !== null ? `${stats.shortestLength}–${stats.longestLength}` : null,
      unit: true,
    },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {items.map((i) => (
        <div key={i.label} className="glass-card rounded-[1.5rem] p-4">
          <dt className="text-xs font-semibold text-muted">{i.label}</dt>
          <dd className="mt-1 font-display text-2xl font-bold">
            {i.value ?? '—'}
            {i.value !== null && i.unit && <span className="ml-1 text-sm font-sans font-semibold text-muted">d</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
