import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { InvitationLink } from '../../components/InvitationLink';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { SelectField, TextField } from '../../components/ui/Field';
import { useToast } from '../../components/ui/Toast';
import { useInviteUser } from '../../hooks/queries';
import { useErrorMessage } from '../../hooks/useErrorMessage';
import { currentLanguage } from '../../i18n';
import type { Locale, Role } from '../../lib/types';
import { EMAIL_RE } from '../auth/validation';

export function InviteUserDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const invite = useInviteUser();
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [locale, setLocale] = useState<Locale>(currentLanguage());
  const [role, setRole] = useState<Role>('USER');
  const [touched, setTouched] = useState(false);
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null);

  const reset = () => {
    setEmail('');
    setFirstName('');
    setLastName('');
    setRole('USER');
    setTouched(false);
    setFallbackUrl(null);
    invite.reset();
  };

  const close = () => {
    reset();
    onClose();
  };

  const emailError = touched && !EMAIL_RE.test(email.trim()) ? t('errors.email') : null;
  const nameError = touched && !firstName.trim() ? t('errors.required') : null;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!EMAIL_RE.test(email.trim()) || !firstName.trim()) return;
    invite.mutate(
      { email: email.trim(), firstName: firstName.trim(), lastName: lastName.trim(), locale, role },
      {
        onSuccess: (res) => {
          if (!res.emailSent && res.invitationUrl) {
            setFallbackUrl(res.invitationUrl);
            return;
          }
          toast(t('admin.inviteSent', { email: email.trim() }));
          close();
        },
      },
    );
  };

  return (
    <Dialog open={open} onClose={close} title={t('admin.inviteTitle')} description={t('admin.inviteText')}>
      {fallbackUrl ? (
        <div className="flex flex-col gap-4">
          <InvitationLink url={fallbackUrl} />
          <Button onClick={close} className="self-end">
            {t('admin.done')}
          </Button>
        </div>
      ) : (
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        {invite.error ? (
          <p role="alert" className="rounded-2xl bg-accent-soft px-4 py-3 text-sm font-semibold text-accent">
            {errorMessage(invite.error)}
          </p>
        ) : null}
        <TextField label={t('auth.email')} type="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} error={emailError} />
        <div className="grid grid-cols-2 gap-3">
          <TextField label={t('auth.firstName')} value={firstName} onChange={(e) => setFirstName(e.target.value)} error={nameError} />
          <TextField label={`${t('auth.lastName')} (${t('common.optional')})`} value={lastName} onChange={(e) => setLastName(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <SelectField
            label={t('admin.preferredLanguage')}
            value={locale}
            onChange={(e) => setLocale(e.target.value as Locale)}
            options={[
              { value: 'es', label: 'Español' },
              { value: 'en', label: 'English' },
            ]}
          />
          <SelectField
            label={t('admin.role')}
            value={role}
            onChange={(e) => setRole(e.target.value as Role)}
            options={[
              { value: 'USER', label: t('admin.roles.USER') },
              { value: 'ADMIN', label: t('admin.roles.ADMIN') },
            ]}
          />
        </div>
        <div className="mt-2 flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={close}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" loading={invite.isPending}>
            {t('admin.inviteSubmit')}
          </Button>
        </div>
      </form>
      )}
    </Dialog>
  );
}
