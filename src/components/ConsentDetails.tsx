import { BadgeCheck, FileText } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useErrorMessage } from '../hooks/useErrorMessage';
import { formatDate } from '../lib/dates';
import { openPdf } from '../lib/pdf';
import type { Consent } from '../lib/types';
import { Button } from './ui/Button';
import { useToast } from './ui/Toast';

/** Who signed a consent, with which certificate and when, plus a button to open the signed PDF. */
export function ConsentDetails({ consent, pdfPath }: { consent: Consent; pdfPath: string }) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const [opening, setOpening] = useState(false);
  const instructor = consent.instructor ? `${consent.instructor.firstName} ${consent.instructor.lastName}`.trim() : null;

  const open = async () => {
    setOpening(true);
    try {
      await openPdf(pdfPath);
    } catch (err) {
      toast(errorMessage(err)!, 'error');
    } finally {
      setOpening(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-stamp-green/15 text-stamp-green">
          <BadgeCheck className="size-5" aria-hidden="true" />
        </span>
        <dl className="grid min-w-0 flex-1 gap-x-4 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
          <dt className="text-muted">{t('consent.signedBy')}</dt>
          <dd className="font-semibold break-words">{consent.signerName ?? '—'}</dd>
          {consent.signerSerial && (
            <>
              <dt className="text-muted">{t('consent.serial')}</dt>
              <dd className="break-words">{consent.signerSerial}</dd>
            </>
          )}
          {consent.signedAt && (
            <>
              <dt className="text-muted">{t('consent.signedOn')}</dt>
              <dd>{formatDate(consent.signedAt, 'PPPp', i18n.language)}</dd>
            </>
          )}
          {consent.signerIssuer && (
            <>
              <dt className="text-muted">{t('consent.issuer')}</dt>
              <dd className="break-words">{consent.signerIssuer}</dd>
            </>
          )}
          {instructor && (
            <>
              <dt className="text-muted">{t('consent.instructor')}</dt>
              <dd>{instructor}</dd>
            </>
          )}
          <dt className="text-muted">{t('consent.code')}</dt>
          <dd className="font-mono text-xs leading-5">{consent.code}</dd>
        </dl>
      </div>
      <Button variant="secondary" size="sm" className="self-start" loading={opening} onClick={() => void open()}>
        <FileText className="size-4" /> {t('consent.viewSigned')}
      </Button>
    </div>
  );
}
