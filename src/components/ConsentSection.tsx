import { Link } from 'react-router';
import { ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useConsent } from '../hooks/queries';
import { ConsentDetails } from './ConsentDetails';
import { Card, SectionTitle } from './ui/Card';

/** The consent signed for the instructor, kept in the user's profile. */
export function ConsentSection() {
  const { t } = useTranslation();
  const consent = useConsent();
  const state = consent.data;
  if (!state || (!state.current && !state.required)) return null;
  return (
    <Card className="flex flex-col gap-4">
      <SectionTitle>{t('consent.sectionTitle')}</SectionTitle>
      {state.current ? (
        <ConsentDetails consent={state.current} pdfPath={`/consent/signed/${state.current.id}`} />
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-muted">{t('consent.pendingText')}</p>
          <Link to="/consent" className="glass-tint inline-flex h-11 items-center gap-2 self-start rounded-full px-5 text-sm font-semibold">
            <ShieldCheck className="size-4" /> {t('consent.signNow')}
          </Link>
        </div>
      )}
    </Card>
  );
}
