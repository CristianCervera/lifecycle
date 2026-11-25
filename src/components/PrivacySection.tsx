import { useState, type FormEvent } from 'react';
import { Download, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth/AuthProvider';
import { useErrorMessage } from '../hooks/useErrorMessage';
import { api } from '../lib/api';
import { Button } from './ui/Button';
import { Card, SectionTitle } from './ui/Card';
import { Dialog } from './ui/Dialog';
import { PasswordField } from './ui/Field';
import { useToast } from './ui/Toast';

/** Data portability and in-app account deletion (GDPR, App Store guideline 5.1.1(v)). */
export function PrivacySection() {
  const { t } = useTranslation();
  const { user, endSession } = useAuth();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const [exporting, setExporting] = useState(false);
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const download = async () => {
    setExporting(true);
    try {
      const data = await api.get<{ exportedAt: string }>('/auth/me/export');
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `lifecycle-${data.exportedAt.slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      toast(errorMessage(err)!, 'error');
    } finally {
      setExporting(false);
    }
  };

  const remove = async (e: FormEvent) => {
    e.preventDefault();
    setDeleting(true);
    setError(null);
    try {
      await api.delete('/auth/me', { password });
      endSession();
    } catch (err) {
      setError(err);
      setDeleting(false);
    }
  };

  return (
    <Card className="flex flex-col gap-4">
      <SectionTitle>{t('settings.privacy')}</SectionTitle>
      <div className="flex flex-col gap-1">
        <Button variant="secondary" onClick={() => void download()} loading={exporting} className="self-start">
          <Download className="size-4" /> {t('settings.exportData')}
        </Button>
        <p className="text-xs text-muted">{t('settings.exportHint')}</p>
      </div>
      {user?.role === 'USER' && (
        <div className="flex flex-col gap-1">
          <Button variant="danger" onClick={() => setOpen(true)} className="self-start">
            <Trash2 className="size-4" /> {t('settings.deleteAccount')}
          </Button>
          <p className="text-xs text-muted">{t('settings.deleteAccountHint')}</p>
        </div>
      )}
      <Dialog
        open={open}
        onClose={() => {
          setOpen(false);
          setPassword('');
          setError(null);
        }}
        title={t('settings.deleteAccountTitle')}
        description={t('settings.deleteAccountText')}
      >
        <form onSubmit={(e) => void remove(e)} className="flex flex-col gap-4">
          {error ? (
            <p role="alert" className="rounded-2xl bg-accent-soft px-4 py-3 text-sm font-semibold text-accent">
              {errorMessage(error)}
            </p>
          ) : null}
          <PasswordField label={t('auth.password')} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <Button type="submit" variant="danger" loading={deleting} disabled={!password} className="self-end">
            {t('settings.deleteAccountSubmit')}
          </Button>
        </form>
      </Dialog>
    </Card>
  );
}
