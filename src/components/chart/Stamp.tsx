import { Baby, Heart, X } from 'lucide-react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { symbolParts, type SymbolCode } from '../../lib/billings-engine';
import { cn } from '../../lib/cn';
import type { Stamp as StampType } from '../../lib/types';

const sizes = {
  xs: 'size-5 rounded-md text-[9px]',
  sm: 'size-8 rounded-[10px] text-xs',
  md: 'size-10 rounded-xl text-sm',
  lg: 'size-16 rounded-2xl text-xl',
};

const DOTS_DARK = '[background-image:radial-gradient(#1b1b1b_1.6px,transparent_2px)] [background-size:7px_7px]';
const DOTS_RED = '[background-image:radial-gradient(var(--stamp-red)_1.6px,transparent_2px)] [background-size:7px_7px]';

function baseClass(base: StampType, baby: boolean) {
  switch (base) {
    case 'RED':
      return 'bg-stamp-red text-white';
    case 'SPOTTING':
      // «Goteo»: red with dots · «Fertilidad con goteo»: white baby with red dots
      return baby ? `bg-stamp-white border-2 border-stamp-white-line text-primary ${DOTS_RED}` : `bg-stamp-red text-white ${DOTS_DARK}`;
    case 'GREEN':
      return 'bg-stamp-green text-white';
    case 'YELLOW':
      return 'bg-stamp-yellow border-2 border-stamp-yellow-line text-[#3d2e00]';
    case 'WHITE':
      return 'bg-stamp-white border-2 border-stamp-white-line text-primary';
    default:
      return 'border-2 border-dashed border-line text-muted bg-transparent';
  }
}

/** Human name of a symbol («Cúspide día 2 con flujo», «Sequedad día 1»…). */
export function symbolLabel(t: TFunction, code: SymbolCode) {
  const m = /^(.*)_(\d)$/.exec(code);
  if (!m) return t(`symbols.${code}`);
  const key = m[1] === 'DRY' ? 'DRY_N' : m[1] === 'DISCHARGE' ? 'DISCHARGE_N' : m[1]!;
  return t(`symbols.${key}`, { count: Number(m[2]) });
}

interface StampProps {
  stamp: StampType;
  /** Official symbol of the day; when given it decides how the stamp is drawn. */
  symbol?: SymbolCode | null;
  size?: keyof typeof sizes;
  isPeak?: boolean;
  peakCount?: number | null;
  /** 1-2-3 after a change (Early Day Rule 4). */
  changeCount?: number | null;
  intercourse?: boolean;
  className?: string;
  decorative?: boolean;
}

export function Stamp({ stamp, symbol, size = 'md', isPeak, peakCount, changeCount, intercourse, className, decorative }: StampProps) {
  const { t } = useTranslation();
  const parts = symbol
    ? symbolParts(symbol)
    : {
        base: stamp,
        baby: (stamp === 'WHITE' && !peakCount && !changeCount) || !!isPeak || !!peakCount,
        peak: !!isPeak,
        count: peakCount ?? changeCount ?? null,
      };
  const label = symbol
    ? symbolLabel(t, symbol)
    : [t(`stamps.${stamp}.label`), isPeak ? t('stamps.peak') : null, peakCount ? `P+${peakCount}` : null, changeCount ? t('stamps.changeCount', { count: changeCount }) : null]
        .filter(Boolean)
        .join(' · ');
  const tiny = size === 'xs';
  const showBaby = parts.baby && !tiny;

  return (
    <span
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative || undefined}
      title={decorative ? undefined : label}
      className={cn('relative inline-grid shrink-0 place-items-center overflow-visible font-display font-bold leading-none', sizes[size], baseClass(parts.base as StampType, parts.baby), className)}
    >
      {showBaby && <Baby className={cn(parts.count || parts.peak ? 'size-[50%] -translate-y-[18%]' : 'size-[58%]', 'opacity-90')} strokeWidth={2.3} />}
      {parts.peak && (
        <X className={cn('absolute text-accent', showBaby ? 'bottom-[4%] size-[38%]' : 'size-[60%]')} strokeWidth={3.5} aria-hidden="true" />
      )}
      {parts.count && (
        <span className={cn(showBaby ? 'absolute bottom-[6%] text-[0.85em]' : 'text-[1.15em]')}>{parts.count}</span>
      )}
      {intercourse && <Heart className="absolute -right-1 -top-1 size-3.5 fill-accent text-accent drop-shadow" aria-hidden="true" />}
    </span>
  );
}

const LEGEND: SymbolCode[] = ['BLEEDING', 'SPOTTING', 'DRY', 'DISCHARGE', 'FERTILE', 'FERTILE_SPOTTING', 'PEAK', 'PEAK_DRY_1', 'PEAK_DISCHARGE_2', 'DRY_1', 'DISCHARGE_2'];

export function StampLegend({ detailed }: { detailed?: boolean }) {
  const { t } = useTranslation();
  return (
    <ul className={cn('grid gap-3', detailed ? 'sm:grid-cols-2' : 'grid-cols-2 sm:grid-cols-3')} aria-label={t('stamps.legend')}>
      {LEGEND.map((s) => (
        <li key={s} className="flex items-center gap-3">
          <Stamp stamp="NONE" symbol={s} size={detailed ? 'md' : 'sm'} decorative />
          <span className="text-sm font-semibold">{symbolLabel(t, s)}</span>
        </li>
      ))}
      <li className="flex items-center gap-3">
        <Stamp stamp="NONE" size={detailed ? 'md' : 'sm'} decorative />
        <span className="text-sm font-semibold">{t('stamps.NONE.label')}</span>
      </li>
    </ul>
  );
}
