import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/ui/Button';
import { PasswordField } from '../../components/ui/Field';
import { useErrorMessage } from '../../hooks/useErrorMessage';
import { api } from '../../lib/api';
import { isStrongPassword } from './validation';

export function ResetPasswordPage() {
  const { token = '' } = useParams();
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [touched, setTouched] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!isStrongPassword(password) || password !== confirm) return;
    setLoading(true);
    setError(null);
    try {
      await api.post('/auth/reset-password', { token, password });
      setDone(true);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div className="flex flex-col gap-5 text-center">
        <p className="rounded-2xl bg-primary-soft p-4 font-semibold text-primary" role="status">
          {t('auth.resetDone')}
        </p>
        <Link to="/login" className="inline-flex min-h-11 items-center justify-center font-semibold text-primary hover:underline">
          {t('auth.backToLogin')}
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      <h1 className="font-display text-4xl font-bold tracking-tight">{t('auth.resetTitle')}</h1>
      {error ? (
        <p role="alert" className="rounded-2xl bg-accent-soft px-4 py-3 text-sm font-semibold text-accent">
          {errorMessage(error)}
        </p>
      ) : null}
      <PasswordField label={t('auth.newPassword')} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} hint={t('auth.passwordHint')} error={touched && !isStrongPassword(password) ? t('errors.passwordRules') : null} />
      <PasswordField label={t('auth.confirmPassword')} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={touched && confirm !== password ? t('errors.passwordMatch') : null} />
      <Button type="submit" size="lg" block loading={loading}>
        {t('auth.resetSubmit')}
      </Button>
    </form>
  );
}
