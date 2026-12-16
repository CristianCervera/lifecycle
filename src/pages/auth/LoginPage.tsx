import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { homeFor, useAuth } from '../../auth/AuthProvider';
import { Button } from '../../components/ui/Button';
import { PasswordField, TextField } from '../../components/ui/Field';
import { useErrorMessage } from '../../hooks/useErrorMessage';

export function LoginPage() {
  const { t } = useTranslation();
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const errorMessage = useErrorMessage();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const user = await login(email.trim(), password);
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from && from !== '/' ? from : homeFor(user), { replace: true });
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      <div>
        <h1 className="font-display text-4xl font-bold tracking-tight">{t('auth.loginTitle')}</h1>
        <p className="mt-2 text-muted">{t('auth.loginSubtitle')}</p>
      </div>
      {error ? (
        <p role="alert" className="rounded-2xl bg-accent-soft px-4 py-3 text-sm font-semibold text-accent">
          {errorMessage(error)}
        </p>
      ) : null}
      <TextField label={t('auth.email')} type="email" autoComplete="email" inputMode="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      <PasswordField label={t('auth.password')} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      <Link to="/forgot-password" className="-mt-3 -mr-2 inline-flex min-h-11 items-center self-end rounded-full px-2 text-sm font-semibold text-primary hover:underline">
        {t('auth.forgot')}
      </Link>
      <Button type="submit" size="lg" block loading={loading} disabled={!email || !password}>
        {t('auth.loginSubmit')}
      </Button>
      <p className="text-center text-sm text-muted">
        {t('auth.noAccount')}{' '}
        <Link to="/register" className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline">
          {t('auth.createAccount')}
        </Link>
      </p>
    </form>
  );
}
