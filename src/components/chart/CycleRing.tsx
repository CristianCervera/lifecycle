import { motion, useReducedMotion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import type { Cycle, Stamp } from '../../lib/types';

const SIZE = 300;
const C = SIZE / 2;
const R = 122;
const STROKE = 20;

const color: Record<Stamp, string> = {
  RED: 'var(--stamp-red)',
  SPOTTING: 'var(--stamp-red)',
  GREEN: 'var(--stamp-green)',
  WHITE: 'var(--stamp-white)',
  YELLOW: 'var(--stamp-yellow)',
  NONE: 'var(--stamp-none)',
};

function polar(angleDeg: number, radius = R) {
  const a = ((angleDeg - 90) * Math.PI) / 180;
  return { x: C + radius * Math.cos(a), y: C + radius * Math.sin(a) };
}

function arc(start: number, end: number) {
  const s = polar(start);
  const e = polar(end);
  const large = end - start > 180 ? 1 : 0;
  return `M ${s.x} ${s.y} A ${R} ${R} 0 ${large} 1 ${e.x} ${e.y}`;
}

interface CycleRingProps {
  cycle: Cycle;
  today: string;
  children?: React.ReactNode;
}

/** Circular representation of the current cycle: one segment per day, coloured with its stamp. */
export function CycleRing({ cycle, today, children }: CycleRingProps) {
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();
  const total = Math.max(28, cycle.length + 3);
  const step = 360 / total;
  const gap = Math.min(2.2, step * 0.22);
  const todayIndex = cycle.days.findIndex((d) => d.date === today);

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[320px]">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="size-full -rotate-0" role="img" aria-label={`${t('today.cycleDay')} ${cycle.length}`}>
        <defs>
          <filter id="ring-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
        </defs>
        {/* Track for the days still to come */}
        {Array.from({ length: total }, (_, i) =>
          i < cycle.days.length ? null : (
            <path key={`f${i}`} d={arc(i * step + gap / 2, (i + 1) * step - gap / 2)} stroke="var(--line)" strokeWidth={STROKE - 8} strokeLinecap="round" fill="none" opacity={0.7} />
          ),
        )}
        {cycle.days.map((d, i) => {
          const path = arc(i * step + gap / 2, (i + 1) * step - gap / 2);
          return (
            <g key={d.date}>
              {(d.stamp === 'WHITE' || d.stamp === 'SPOTTING') && (
                <path d={path} stroke={d.stamp === 'WHITE' ? 'var(--stamp-white-line)' : 'var(--stamp-red)'} strokeWidth={STROKE + 3} strokeLinecap="round" fill="none" />
              )}
              <motion.path
                d={path}
                stroke={d.stamp === 'SPOTTING' ? 'var(--stamp-white)' : color[d.stamp]}
                strokeWidth={d.stamp === 'NONE' ? STROKE - 8 : STROKE - (d.stamp === 'WHITE' || d.stamp === 'SPOTTING' ? 1 : 0)}
                strokeLinecap="round"
                fill="none"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ delay: i * 0.025, duration: 0.35, ease: 'easeOut' }}
              />
            </g>
          );
        })}
        {cycle.days.map((d, i) => {
          if (!d.isPeak && !d.peakCount && !d.changeCount) return null;
          const p = polar((i + 0.5) * step, R + STROKE + 2);
          return (
            <text key={`p${d.date}`} x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central" className={`${d.changeCount ? 'fill-primary' : 'fill-accent'} font-display text-[13px] font-bold`}>
              {d.isPeak ? t('stamps.peakShort') : (d.peakCount ?? d.changeCount)}
            </text>
          );
        })}
        {todayIndex >= 0 && (
          <>
            <circle {...(() => { const p = polar((todayIndex + 0.5) * step); return { cx: p.x, cy: p.y }; })()} r={15} fill="var(--accent)" opacity={0.45} filter="url(#ring-glow)" />
            <motion.circle
              {...(() => { const p = polar((todayIndex + 0.5) * step); return { cx: p.x, cy: p.y }; })()}
              r={7}
              fill="var(--surface)"
              stroke="var(--accent)"
              strokeWidth={3.5}
              animate={reduceMotion ? undefined : { scale: [1, 1.18, 1] }}
              transition={{ repeat: Infinity, duration: 2.4 }}
              style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
            />
          </>
        )}
      </svg>
      <div className="absolute inset-0 grid place-items-center p-16 text-center">{children}</div>
    </div>
  );
}
