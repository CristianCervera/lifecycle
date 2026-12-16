import { useRef, useState, type ChangeEvent } from 'react';
import { Link } from 'react-router';
import { Download, ExternalLink, FileSignature, ShieldCheck, Upload } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ConsentDetails } from '../../components/ConsentDetails';
import { NextAppointmentCard } from '../../components/appointments/NextAppointmentCard';
import { Button } from '../../components/ui/Button';
import { Card, SectionTitle } from '../../components/ui/Card';
import { SectionLoader } from '../../components/ui/Spinner';
import { useToast } from '../../components/ui/Toast';
import { useConsent, useUploadConsent } from '../../hooks/queries';
import { useErrorMessage } from '../../hooks/useErrorMessage';
import { downloadPdf } from '../../lib/pdf';

const AUTOFIRMA_URL = 'https://firmaelectronica.gob.es/Home/Descargas.html';
const MAX_BYTES = 8 * 1024 * 1024;

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-4">
      <span className="glass-tint grid size-9 shrink-0 place-items-center rounded-full font-display font-bold">{n}</span>
      <div className="flex min-w-0 flex-1 flex-col gap-2 pt-1">
        <h2 className="font-bold">{title}</h2>
        {children}
      </div>
    </li>
  );
}

/**
 * Consent for the instructor, signed by the user with their digital certificate:
 * download the document, sign it (AutoFirma or similar, PAdES) and upload it.
 */
export function ConsentPage() {
  const { t } = useTranslation();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const consent = useConsent();
  const upload = useUploadConsent();
  const fileInput = useRef<HTMLInputElement>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (consent.isLoading) return <SectionLoader />;
  const state = consent.data;
  const instructor = state?.instructor ? `${state.instructor.firstName} ${state.instructor.lastName}`.trim() : '';

  const download = async () => {
    setDownloading(true);
    try {
      await downloadPdf('/consent/document', t('consent.fileName'));
      setDownloaded(true);
    } catch (err) {
      toast(errorMessage(err)!, 'error');
    } finally {
      setDownloading(false);
    }
  };

  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    if (file.size > MAX_BYTES) return setError(t('errors.FILE_TOO_LARGE'));
    upload.mutate(file, {
      onSuccess: () => toast(t('consent.uploaded')),
      onError: (err) => setError(errorMessage(err)),
    });
  };

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <header className="flex items-start gap-4">
        <span className="glass-tint grid size-12 shrink-0 place-items-center rounded-2xl">
          <ShieldCheck className="size-6" aria-hidden="true" />
        </span>
        <div>
          <h1 className="font-display text-3xl font-bold leading-tight">{t('consent.title')}</h1>
          <p className="mt-1 text-muted">
            {state?.current ? t('consent.signedIntro') : state?.instructor ? t('consent.intro', { name: instructor }) : t('consent.noInstructor')}
          </p>
        </div>
      </header>

      <NextAppointmentCard />

      {state?.current && (
        <Card className="flex flex-col gap-4">
          <SectionTitle>{t('consent.signedTitle')}</SectionTitle>
          <ConsentDetails consent={state.current} pdfPath={`/consent/signed/${state.current.id}`} />
          <Link to="/today" className="glass-tint inline-flex h-11 items-center justify-center self-start rounded-full px-5 text-sm font-semibold">
            {t('consent.continue')}
          </Link>
        </Card>
      )}

      {state?.required && (
        <Card className="flex flex-col gap-6">
          <p className="text-sm">{t('consent.why')}</p>
          <ol className="flex flex-col gap-6">
            <Step n={1} title={t('consent.step1')}>
              <p className="text-sm text-muted">{t('consent.step1Text')}</p>
              <Button variant={downloaded ? 'secondary' : 'primary'} className="self-start" loading={downloading} onClick={() => void download()}>
                <Download className="size-4" /> {t('consent.download')}
              </Button>
            </Step>
            <Step n={2} title={t('consent.step2')}>
              <p className="text-sm text-muted">{t('consent.step2Text')}</p>
              <a href={AUTOFIRMA_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-primary underline-offset-4 hover:underline">
                <FileSignature className="size-4" aria-hidden="true" /> {t('consent.getAutofirma')} <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
              <p className="text-xs text-muted">{t('consent.step2Note')}</p>
            </Step>
            <Step n={3} title={t('consent.step3')}>
              <p className="text-sm text-muted">{t('consent.step3Text')}</p>
              <input ref={fileInput} type="file" accept="application/pdf,.pdf" className="sr-only" aria-label={t('consent.upload')} onChange={onFile} />
              <Button className="self-start" loading={upload.isPending} onClick={() => fileInput.current?.click()}>
                <Upload className="size-4" /> {t('consent.upload')}
              </Button>
              {error && (
                <p role="alert" className="rounded-2xl bg-accent-soft p-3 text-sm text-accent">
                  {error}
                </p>
              )}
            </Step>
          </ol>
          <p className="text-xs text-muted">{t('consent.privacy')}</p>
        </Card>
      )}
    </div>
  );
}
