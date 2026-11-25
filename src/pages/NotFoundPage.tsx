import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { homeFor, useAuth } from '../auth/AuthProvider';
import { Stamp } from '../components/chart/Stamp';

export function NotFoundPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  return (
    <div className="grid min-h-dvh place-items-center bg-aurora p-6 text-center">
      <div className="flex flex-col items-center gap-4">
        <div className="flex gap-2">
          <Stamp stamp="RED" decorative />
          <Stamp stamp="NONE" decorative />
          <Stamp stamp="GREEN" decorative />
        </div>
        <h1 className="font-display text-5xl font-bold">404</h1>
        <p className="text-muted">{t('notFound.title')}</p>
        <Link to={user ? homeFor(user) : '/login'} className="font-semibold text-primary hover:underline">
          {t('notFound.cta')}
        </Link>
      </div>
    </div>
  );
}
