import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { MailCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/ui/Button';
import { TextField } from '../../components/ui/Field';
import { useErrorMessage } from '../../hooks/useErrorMessage';
import { api } from '../../lib/api';
import { EMAIL_RE } from './validation';

export function ForgotPasswordPage() {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!EMAIL_RE.test(email.trim())) return;
    setLoading(true);
    setError(null);
    try {
      await api.post('/auth/forgot-password', { email: email.trim() });
      setSent(true);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <div className="flex flex-col items-center gap-4 text-center">
        <span className="grid size-16 place-items-center rounded-3xl bg-primary-soft text-primary">
          <MailCheck className="size-8" />
        </span>
        <p className="text-lg">{t('auth.forgotSent', { email: email.trim() })}</p>
        <Link to="/login" className="inline-flex min-h-11 items-center justify-center font-semibold text-primary hover:underline">
          {t('auth.backToLogin')}
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      <div>
        <h1 className="font-display text-4xl font-bold tracking-tight">{t('auth.forgotTitle')}</h1>
        <p className="mt-2 text-muted">{t('auth.forgotSubtitle')}</p>
      </div>
      {error ? (
        <p role="alert" className="rounded-2xl bg-accent-soft px-4 py-3 text-sm font-semibold text-accent">
          {errorMessage(error)}
        </p>
      ) : null}
      <TextField label={t('auth.email')} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <Button type="submit" size="lg" block loading={loading} disabled={!EMAIL_RE.test(email.trim())}>
        {t('auth.forgotSubmit')}
      </Button>
      <Link to="/login" className="inline-flex min-h-11 items-center justify-center text-sm font-semibold text-primary hover:underline">
        {t('auth.backToLogin')}
      </Link>
    </form>
  );
}
