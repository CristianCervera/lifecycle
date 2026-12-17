import { Outlet } from 'react-router';
import { motion, useReducedMotion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { LanguageSwitcher } from '../LanguageSwitcher';
import { Wordmark } from '../ui/Logo';
import { LegalLinks } from '../../pages/LegalPage';

const HERO_STAMPS = [
  'var(--stamp-red)', 'var(--stamp-red)', 'var(--stamp-red)', 'var(--stamp-red)', 'var(--stamp-green)', 'var(--stamp-green)',
  'var(--stamp-green)', 'var(--stamp-white)', 'var(--stamp-white)', 'var(--stamp-white)', 'var(--stamp-white)', 'var(--stamp-white)',
  'var(--stamp-white)', 'var(--stamp-white)', 'var(--stamp-white)', 'var(--stamp-green)', 'var(--stamp-yellow)', 'var(--stamp-green)',
  'var(--stamp-green)', 'var(--stamp-yellow)', 'var(--stamp-green)', 'var(--stamp-green)', 'var(--stamp-green)', 'var(--stamp-green)',
  'var(--stamp-yellow)', 'var(--stamp-green)', 'var(--stamp-green)', 'var(--stamp-green)',
];

function HeroOrbit() {
  const reduceMotion = useReducedMotion();
  return (
    <motion.svg viewBox="0 0 400 400" className="w-full max-w-md" animate={reduceMotion ? undefined : { rotate: 360 }} transition={{ repeat: Infinity, duration: 120, ease: 'linear' }} aria-hidden="true">
      {HERO_STAMPS.map((fill, i) => {
        const a = (i / HERO_STAMPS.length) * Math.PI * 2 - Math.PI / 2;
        const x = 200 + 150 * Math.cos(a);
        const y = 200 + 150 * Math.sin(a);
        return (
          <motion.rect
            key={i}
            x={x - 13}
            y={y - 13}
            width={26}
            height={26}
            rx={8}
            fill={fill}
            stroke="rgba(255,255,255,.6)"
            strokeWidth={fill.includes('white') ? 2 : 0}
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 + i * 0.04, type: 'spring' }}
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
          />
        );
      })}
      <circle cx="200" cy="200" r="98" fill="rgba(255,255,255,.08)" />
      <circle cx="200" cy="200" r="64" fill="rgba(255,255,255,.1)" />
    </motion.svg>
  );
}

export function AuthLayout() {
  const { t } = useTranslation();
  return (
    <div className="grid min-h-dvh bg-aurora lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden overflow-hidden bg-[linear-gradient(140deg,#0f3242_0%,#1e536e_45%,#2e7f99_100%)] p-12 text-white lg:flex lg:flex-col">
        <Wordmark className="[&_span]:text-white" />
        <div className="flex flex-1 items-center justify-center">
          <HeroOrbit />
        </div>
        <h2 className="font-display text-4xl font-bold leading-tight">
          {t('auth.heroTitle')}
          <br />
          <span className="text-[#f6d7a7]">{t('auth.heroTitleAccent')}</span>
        </h2>
        <p className="mt-4 max-w-md text-white/80">{t('auth.heroText')}</p>
      </section>

      <section className="flex flex-col px-5 pb-8 pt-[max(env(safe-area-inset-top),1.25rem)] sm:px-10">
        <div className="flex items-center justify-between">
          <span className="glass-clear inline-flex items-center rounded-full py-1.5 pl-1.5 pr-4 lg:invisible">
            <Wordmark className="[&_svg]:size-8 [&_span]:text-lg" />
          </span>
          <LanguageSwitcher />
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <motion.div className="glass-card w-full max-w-md rounded-[2.25rem] p-6 sm:p-8" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <Outlet />
          </motion.div>
        </div>
        <p className="mx-auto max-w-md text-center text-xs text-muted">{t('common.disclaimer')}</p>
        <LegalLinks className="mx-auto -mb-2 flex items-center justify-center text-xs font-semibold text-muted" />
      </section>
    </div>
  );
}
