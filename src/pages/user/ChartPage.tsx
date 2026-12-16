import { useNavigate } from 'react-router';
import { CalendarHeart } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CycleCard } from '../../components/chart/CycleCard';
import { ExportChartButton } from '../../components/chart/ExportChartButton';
import { StampLegend } from '../../components/chart/Stamp';
import { StatsGrid } from '../../components/chart/StatsGrid';
import { Card, PageHeader } from '../../components/ui/Card';
import { SectionLoader } from '../../components/ui/Spinner';
import { useCouple, useCycles } from '../../hooks/queries';

export function ChartPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const cycles = useCycles();
  const couple = useCouple();
  const sharedWith = couple.data?.couple?.status === 'ACCEPTED' ? couple.data.couple.partner?.firstName : null;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t('chart.title')}
        subtitle={sharedWith ? `${t('chart.subtitle')} · ${t('couple.sharedWith', { name: sharedWith })}` : t('chart.subtitle')}
        action={
          cycles.data?.cycles.length ? (
            <ExportChartButton path="/cycles/pdf" currentCycleStart={cycles.data.cycles.find((c) => c.isCurrent)?.startDate} />
          ) : null
        }
      />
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
          <details className="glass-card group rounded-[1.75rem] p-5">
            <summary className="-my-2 flex min-h-11 cursor-pointer list-none items-center text-sm font-bold text-primary">{t('stamps.legend')}</summary>
            <div className="mt-4">
              <StampLegend />
            </div>
          </details>
          <div className="flex flex-col gap-4">
            {cycles.data.cycles.map((c) => (
              <CycleCard
                key={c.startDate}
                cycle={c}
                onSelectDay={(date) => navigate(`/log/${date}`)}
                // The current cycle is shown large; past ones can be expanded
                large={c.isCurrent}
                expandable
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
