import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { Trans, useTranslation } from 'react-i18next';
import { homeFor, useAuth } from '../../auth/AuthProvider';
import { Button } from '../../components/ui/Button';
import { PasswordField, TextField } from '../../components/ui/Field';
import { useErrorMessage } from '../../hooks/useErrorMessage';
import { currentLanguage } from '../../i18n';
import { api, type Session } from '../../lib/api';
import { isStrongPassword } from './validation';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Open sign-up: anyone can create their account. */
export function RegisterPage() {
  const { t } = useTranslation();
  const { startSession } = useAuth();
  const navigate = useNavigate();
  const errorMessage = useErrorMessage();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(false);

  const errors = {
    firstName: !firstName.trim() ? t('errors.required') : null,
    email: !EMAIL_RE.test(email.trim()) ? t('errors.email') : null,
    password: !isStrongPassword(password) ? t('errors.passwordRules') : null,
    confirm: confirm !== password ? t('errors.passwordMatch') : null,
    acceptedTerms: !acceptedTerms ? t('auth.acceptTermsRequired') : null,
    accepted: !accepted ? t('auth.acceptRequired') : null,
  };
  const show = (k: keyof typeof errors) => (touched ? errors[k] : null);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (Object.values(errors).some(Boolean)) return;
    setLoading(true);
    setError(null);
    try {
      const session = await api.post<Session>('/auth/register', {
        email: email.trim(),
        password,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        locale: currentLanguage(),
        acceptTerms: true,
      });
      startSession(session);
      navigate(homeFor(session.user), { replace: true });
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <div className="mb-1">
        <h1 className="font-display text-4xl font-bold tracking-tight">{t('auth.registerTitle')}</h1>
        <p className="mt-2 text-muted">{t('auth.registerSubtitle')}</p>
      </div>
      {error ? (
        <p role="alert" className="rounded-2xl bg-accent-soft px-4 py-3 text-sm font-semibold text-accent">
          {errorMessage(error)}
        </p>
      ) : null}
      <div className="grid grid-cols-2 gap-3">
        <TextField label={t('auth.firstName')} autoComplete="given-name" value={firstName} onChange={(e) => setFirstName(e.target.value)} error={show('firstName')} />
        <TextField label={t('auth.lastName')} autoComplete="family-name" value={lastName} onChange={(e) => setLastName(e.target.value)} />
      </div>
      <TextField label={t('auth.email')} type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} error={show('email')} />
      <PasswordField label={t('auth.password')} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} error={show('password')} hint={t('auth.passwordHint')} />
      <PasswordField label={t('auth.confirmPassword')} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={show('confirm')} />
      <label className="flex cursor-pointer items-start gap-3 text-sm">
        <input type="checkbox" checked={acceptedTerms} onChange={(e) => setAcceptedTerms(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[var(--primary)]" />
        <span>
          <Trans
            i18nKey="auth.acceptTerms"
            components={{
              terms: <a href="/terms" target="_blank" rel="noopener" className="font-semibold text-primary underline" />,
              privacy: <a href="/privacy" target="_blank" rel="noopener" className="font-semibold text-primary underline" />,
            }}
          />
        </span>
      </label>
      {show('acceptedTerms') && <p className="-mt-2 text-xs font-semibold text-accent">{show('acceptedTerms')}</p>}
      <label className="flex cursor-pointer items-start gap-3 text-sm">
        <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[var(--primary)]" />
        <span>{t('auth.acceptHealthData')}</span>
      </label>
      {show('accepted') && <p className="-mt-2 text-xs font-semibold text-accent">{show('accepted')}</p>}
      <Button type="submit" size="lg" block loading={loading} className="mt-1">
        {t('auth.registerSubmit')}
      </Button>
      <p className="text-center text-sm text-muted">
        {t('auth.haveAccount')}{' '}
        <Link to="/login" className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline">
          {t('auth.loginSubmit')}
        </Link>
      </p>
    </form>
  );
}
