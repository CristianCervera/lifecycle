import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { TextField } from '../../components/ui/Field';
import { useToast } from '../../components/ui/Toast';
import { useClaimUser } from '../../hooks/queries';
import { useErrorMessage } from '../../hooks/useErrorMessage';

/** The instructor adds a person who already registered (and their linked account) to their tutoring. */
export function ClaimUserDialog({ open, onClose, initialEmail = '' }: { open: boolean; onClose: () => void; initialEmail?: string }) {
  const { t } = useTranslation();
  const toast = useToast();
  const navigate = useNavigate();
  const errorMessage = useErrorMessage();
  const claim = useClaimUser();
  const [email, setEmail] = useState(initialEmail);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    claim.mutate(email.trim(), {
      onSuccess: ({ user }) => {
        toast(t('claim.done', { name: user.firstName }));
        onClose();
        navigate(`/admin/users/${user.id}`);
      },
    });
  };

  return (
    <Dialog open={open} onClose={onClose} title={t('claim.title')} description={t('claim.text')}>
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <TextField label={t('auth.email')} type="email" inputMode="email" autoComplete="off" required value={email} onChange={(e) => setEmail(e.target.value)} />
        {claim.error ? (
          <p role="alert" className="rounded-2xl bg-accent-soft px-4 py-3 text-sm font-semibold text-accent">
            {errorMessage(claim.error)}
          </p>
        ) : null}
        <Button type="submit" size="lg" block loading={claim.isPending} disabled={!email.trim()}>
          {t('claim.submit')}
        </Button>
      </form>
    </Dialog>
  );
}
