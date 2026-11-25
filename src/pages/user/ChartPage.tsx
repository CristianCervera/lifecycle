import { useNavigate } from 'react-router';
import { CalendarHeart } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CycleCard } from '../../components/chart/CycleCard';
import { StampLegend } from '../../components/chart/Stamp';
import { StatsGrid } from '../../components/chart/StatsGrid';
import { Card, PageHeader } from '../../components/ui/Card';
import { SectionLoader } from '../../components/ui/Spinner';
import { useCycles } from '../../hooks/queries';

export function ChartPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const cycles = useCycles();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('chart.title')} subtitle={t('chart.subtitle')} />
      {cycles.isLoading ? (
        <SectionLoader />
      ) : !cycles.data?.cycles.length ? (
        <Card className="flex flex-col items-center gap-3 py-14 text-center text-muted">
          <CalendarHeart className="size-10 text-primary" />
          <p>{t('chart.empty')}</p>
        </Card>
      ) : (
        <>
          <StatsGrid stats={cycles.data.stats} />
          <details className="group rounded-3xl border border-line/70 bg-surface p-5">
            <summary className="-my-2 flex min-h-11 cursor-pointer list-none items-center text-sm font-bold text-primary">{t('stamps.legend')}</summary>
            <div className="mt-4">
              <StampLegend />
            </div>
          </details>
          <div className="flex flex-col gap-4">
            {cycles.data.cycles.map((c) => (
              <CycleCard key={c.startDate} cycle={c} onSelectDay={(date) => navigate(`/log/${date}`)} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
