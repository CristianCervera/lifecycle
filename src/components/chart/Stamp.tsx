import { Baby, Heart } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../lib/cn';
import type { Stamp as StampType } from '../../lib/types';

const sizes = {
  xs: 'size-5 rounded-md text-[9px]',
  sm: 'size-8 rounded-[10px] text-xs',
  md: 'size-10 rounded-xl text-sm',
  lg: 'size-16 rounded-2xl text-xl',
};

const styles: Record<StampType, string> = {
  RED: 'bg-stamp-red text-white',
  SPOTTING:
    'bg-stamp-white border-2 border-stamp-red text-stamp-red [background-image:radial-gradient(var(--stamp-red)_1.2px,transparent_1.6px)] [background-size:6px_6px]',
  GREEN: 'bg-stamp-green text-white',
  WHITE: 'bg-stamp-white border-2 border-stamp-white-line text-primary',
  YELLOW: 'bg-stamp-yellow border-2 border-stamp-yellow-line text-[#4a3700]',
  NONE: 'border-2 border-dashed border-line text-muted bg-transparent',
};

interface StampProps {
  stamp: StampType;
  size?: keyof typeof sizes;
  isPeak?: boolean;
  peakCount?: number | null;
  /** 1-2-3 after a change (Early Day Rule 4). */
  changeCount?: number | null;
  intercourse?: boolean;
  className?: string;
  decorative?: boolean;
}

export function Stamp({ stamp, size = 'md', isPeak, peakCount, changeCount, intercourse, className, decorative }: StampProps) {
  const { t } = useTranslation();
  const showBaby = stamp === 'WHITE' && !isPeak && !peakCount && !changeCount && size !== 'xs';
  const label = [t(`stamps.${stamp}.label`), isPeak ? t('stamps.peak') : null, peakCount ? `P+${peakCount}` : null, changeCount ? t('stamps.changeCount', { count: changeCount }) : null]
    .filter(Boolean)
    .join(' · ');

  return (
    <span
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative || undefined}
      title={decorative ? undefined : label}
      className={cn('relative inline-grid shrink-0 place-items-center font-display font-bold', sizes[size], styles[stamp], className)}
    >
      {isPeak ? (
        <span className={cn(stamp === 'RED' || stamp === 'GREEN' ? 'text-white' : 'text-accent')}>{t('stamps.peakShort')}</span>
      ) : peakCount ? (
        <span className="text-accent">{peakCount}</span>
      ) : changeCount ? (
        <span className={cn(stamp === 'GREEN' ? 'text-white' : 'text-primary')}>{changeCount}</span>
      ) : showBaby ? (
        <Baby className="size-[55%] opacity-80" strokeWidth={2.2} />
      ) : null}
      {intercourse && (
        <Heart className="absolute -right-1 -top-1 size-3.5 fill-accent text-accent drop-shadow" aria-hidden="true" />
      )}
    </span>
  );
}

const LEGEND: StampType[] = ['RED', 'SPOTTING', 'GREEN', 'WHITE', 'YELLOW', 'NONE'];

export function StampLegend({ detailed }: { detailed?: boolean }) {
  const { t } = useTranslation();
  return (
    <ul className={cn('grid gap-3', detailed ? 'sm:grid-cols-2' : 'grid-cols-2 sm:grid-cols-3')} aria-label={t('stamps.legend')}>
      {LEGEND.map((s) => (
        <li key={s} className="flex items-center gap-3">
          <Stamp stamp={s} size={detailed ? 'md' : 'sm'} decorative />
          <span className="min-w-0">
            <span className="block text-sm font-semibold">{t(`stamps.${s}.label`)}</span>
            {detailed && <span className="block text-xs text-muted">{t(`stamps.${s}.desc`)}</span>}
          </span>
        </li>
      ))}
      {detailed && (
        <li className="flex items-center gap-3">
          <Stamp stamp="WHITE" isPeak size="md" decorative />
          <span>
            <span className="block text-sm font-semibold">{t('stamps.peak')} · 1 · 2 · 3</span>
            <span className="block text-xs text-muted">{t('observation.peakHint')}</span>
          </span>
        </li>
      )}
    </ul>
  );
}
