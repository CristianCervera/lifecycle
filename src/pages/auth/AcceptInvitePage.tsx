import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { homeFor, useAuth } from '../../auth/AuthProvider';
import { Button } from '../../components/ui/Button';
import { PasswordField, TextField } from '../../components/ui/Field';
import { SectionLoader } from '../../components/ui/Spinner';
import { useErrorMessage } from '../../hooks/useErrorMessage';
import { currentLanguage } from '../../i18n';
import { api, type Session } from '../../lib/api';
import type { Locale } from '../../lib/types';
import { isStrongPassword } from './validation';

interface Invitation {
  email: string;
  firstName: string;
  lastName: string;
  locale: Locale;
}

export function AcceptInvitePage() {
  const { token = '' } = useParams();
  const { t, i18n } = useTranslation();
  const { startSession } = useAuth();
  const navigate = useNavigate();
  const errorMessage = useErrorMessage();
  const invitation = useQuery({ queryKey: ['invitation', token], queryFn: () => api.get<Invitation>(`/auth/invitations/${token}`), retry: false });

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!invitation.data) return;
    setFirstName(invitation.data.firstName);
    setLastName(invitation.data.lastName);
    void i18n.changeLanguage(invitation.data.locale);
  }, [invitation.data, i18n]);

  if (invitation.isLoading) return <SectionLoader />;
  if (invitation.error) {
    return (
      <div className="flex flex-col gap-5 text-center">
        <h1 className="font-display text-3xl font-bold">{t('auth.inviteTitle')}</h1>
        <p role="alert" className="rounded-2xl bg-accent-soft p-4 text-sm font-semibold text-accent">
          {errorMessage(invitation.error)}
        </p>
        <Link to="/login" className="inline-flex min-h-11 items-center justify-center font-semibold text-primary hover:underline">
          {t('auth.backToLogin')}
        </Link>
      </div>
    );
  }

  const passwordError = touched && !isStrongPassword(password) ? t('errors.passwordRules') : null;
  const confirmError = touched && confirm !== password ? t('errors.passwordMatch') : null;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!isStrongPassword(password) || password !== confirm || !firstName.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const session = await api.post<Session>(`/auth/invitations/${token}/accept`, {
        password,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        locale: currentLanguage(),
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
        <h1 className="font-display text-4xl font-bold tracking-tight">{t('auth.inviteTitle')}</h1>
        <p className="mt-2 text-muted">{t('auth.inviteSubtitle')}</p>
      </div>
      {error ? (
        <p role="alert" className="rounded-2xl bg-accent-soft px-4 py-3 text-sm font-semibold text-accent">
          {errorMessage(error)}
        </p>
      ) : null}
      <TextField label={t('auth.email')} value={invitation.data?.email ?? ''} readOnly disabled />
      <div className="grid grid-cols-2 gap-3">
        <TextField label={t('auth.firstName')} autoComplete="given-name" value={firstName} onChange={(e) => setFirstName(e.target.value)} error={touched && !firstName.trim() ? t('errors.required') : null} />
        <TextField label={t('auth.lastName')} autoComplete="family-name" value={lastName} onChange={(e) => setLastName(e.target.value)} />
      </div>
      <PasswordField label={t('auth.password')} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} error={passwordError} hint={t('auth.passwordHint')} />
      <PasswordField label={t('auth.confirmPassword')} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={confirmError} />
      <Button type="submit" size="lg" block loading={loading} className="mt-2">
        {t('auth.inviteSubmit')}
      </Button>
    </form>
  );
}
