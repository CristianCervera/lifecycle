import { useState, type FormEvent } from 'react';
import { LogOut, Monitor, Moon, Smartphone, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth/AuthProvider';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { ConsentSection } from '../components/ConsentSection';
import { CalendarConnect } from '../components/appointments/CalendarConnect';
import { CoupleSection } from '../components/CoupleSection';
import { PrivacySection } from '../components/PrivacySection';
import { ReminderSection } from '../components/ReminderSection';
import { Button } from '../components/ui/Button';
import { Card, PageHeader, SectionTitle } from '../components/ui/Card';
import { ChoiceGroup } from '../components/ui/Choice';
import { PasswordField, TextField } from '../components/ui/Field';
import { useToast } from '../components/ui/Toast';
import { useChangePassword, useUpdateProfile } from '../hooks/queries';
import { useErrorMessage } from '../hooks/useErrorMessage';
import { useTheme, type ThemePreference } from '../hooks/useTheme';
import { isStrongPassword } from './auth/validation';

export function SettingsPage() {
  const { t } = useTranslation();
  const { user, setUser, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const updateProfile = useUpdateProfile();
  const changePassword = useChangePassword();

  const [firstName, setFirstName] = useState(user?.firstName ?? '');
  const [lastName, setLastName] = useState(user?.lastName ?? '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const saveProfile = (e: FormEvent) => {
    e.preventDefault();
    if (!firstName.trim()) return;
    updateProfile.mutate(
      { firstName: firstName.trim(), lastName: lastName.trim() },
      {
        onSuccess: ({ user: u }) => {
          setUser(u);
          toast(t('settings.profileSaved'));
        },
        onError: (err) => toast(errorMessage(err)!, 'error'),
      },
    );
  };

  const savePassword = (e: FormEvent) => {
    e.preventDefault();
    if (!isStrongPassword(newPassword)) return;
    changePassword.mutate(
      { currentPassword, newPassword },
      {
        onSuccess: () => {
          setCurrentPassword('');
          setNewPassword('');
          toast(t('settings.passwordChanged'));
        },
        onError: (err) => toast(errorMessage(err)!, 'error'),
      },
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('settings.title')} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <SectionTitle className="mb-4">{t('settings.profile')}</SectionTitle>
          <form onSubmit={saveProfile} className="flex flex-col gap-4">
            <TextField label={t('auth.email')} value={user?.email ?? ''} disabled readOnly />
            <div className="grid grid-cols-2 gap-3">
              <TextField label={t('auth.firstName')} value={firstName} onChange={(e) => setFirstName(e.target.value)} />
              <TextField label={t('auth.lastName')} value={lastName} onChange={(e) => setLastName(e.target.value)} />
            </div>
            <Button type="submit" variant="soft" loading={updateProfile.isPending} className="self-start">
              {t('settings.saveProfile')}
            </Button>
          </form>
        </Card>

        <Card className="flex flex-col gap-5">
          <SectionTitle>{t('settings.appearance')}</SectionTitle>
          <div className="flex items-center justify-between gap-4">
            <span className="font-semibold">{t('common.language')}</span>
            <LanguageSwitcher />
          </div>
          <div>
            <p className="mb-3 font-semibold">{t('settings.theme.label')}</p>
            <ChoiceGroup<ThemePreference>
              label={t('settings.theme.label')}
              value={theme}
              onChange={setTheme}
              columns={3}
              compact
              options={[
                { value: 'light', title: t('settings.theme.light'), icon: <Sun className="size-5" /> },
                { value: 'dark', title: t('settings.theme.dark'), icon: <Moon className="size-5" /> },
                { value: 'system', title: t('settings.theme.system'), icon: <Monitor className="size-5" /> },
              ]}
            />
          </div>
        </Card>

        <Card>
          <SectionTitle className="mb-4">{t('settings.security')}</SectionTitle>
          <form onSubmit={savePassword} className="flex flex-col gap-4">
            <PasswordField label={t('settings.currentPassword')} autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
            <PasswordField
              label={t('auth.newPassword')}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              hint={t('auth.passwordHint')}
              error={newPassword && !isStrongPassword(newPassword) ? t('errors.passwordRules') : null}
            />
            <Button type="submit" variant="soft" loading={changePassword.isPending} disabled={!currentPassword || !isStrongPassword(newPassword)} className="self-start">
              {t('settings.changePassword')}
            </Button>
          </form>
        </Card>

        {user?.role === 'USER' && <ConsentSection />}
        {user?.role === 'USER' && <CoupleSection />}
        {user?.role === 'USER' && <ReminderSection />}
        <CalendarConnect />

        <PrivacySection />

        <Card className="flex flex-col gap-4">
          <SectionTitle>{t('settings.about')}</SectionTitle>
          <p className="flex gap-3 text-sm text-muted">
            <Smartphone className="size-5 shrink-0 text-primary" /> {t('settings.install')}
          </p>
          <p className="text-xs leading-relaxed text-muted">{t('common.disclaimer')}</p>
          <Button variant="secondary" onClick={() => void logout()} className="self-start">
            <LogOut className="size-4" /> {t('common.logout')}
          </Button>
        </Card>
      </div>
    </div>
  );
}
