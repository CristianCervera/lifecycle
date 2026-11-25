import { useTranslation } from 'react-i18next';
import { cn } from '../../lib/cn';
import { Logo } from './Logo';

export function Spinner({ className }: { className?: string }) {
  return (
    <svg className={cn('animate-spin', className ?? 'size-5')} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function FullScreenLoader() {
  const { t } = useTranslation();
  return (
    <div className="grid min-h-dvh place-items-center bg-aurora" role="status" aria-label={t('common.loading')}>
      <Logo className="size-14 animate-pulse" />
    </div>
  );
}

export function SectionLoader() {
  const { t } = useTranslation();
  return (
    <div className="grid place-items-center py-16 text-primary" role="status" aria-label={t('common.loading')}>
      <Spinner className="size-7" />
    </div>
  );
}
