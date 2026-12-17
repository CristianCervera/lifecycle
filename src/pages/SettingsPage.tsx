import { Link } from 'react-router';
import { ChevronRight, LogOut, Monitor, Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth/AuthProvider';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { ConsentSection } from '../components/ConsentSection';
import { CalendarConnect } from '../components/appointments/CalendarConnect';
import { CoupleSection } from '../components/CoupleSection';
import { PrivacySection } from '../components/PrivacySection';
import { ReminderSection } from '../components/ReminderSection';
import { Button } from '../components/ui/Button';
import { Avatar, Card, PageHeader, SectionTitle } from '../components/ui/Card';
import { ChoiceGroup } from '../components/ui/Choice';
import { useTheme, type ThemePreference } from '../hooks/useTheme';
import { InstallAppCard } from '../components/pwa/InstallAppCard';
import { LegalLinks } from './LegalPage';

export function SettingsPage() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('settings.title')} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Link to="/profile" className="glass-card group flex items-center gap-4 rounded-[1.75rem] p-5 transition hover:-translate-y-0.5">
          <Avatar name={`${user?.firstName ?? ''} ${user?.lastName ?? ''}`} src={user?.avatarPath} className="size-14 rounded-full text-lg" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-bold">{`${user?.firstName ?? ''} ${user?.lastName ?? ''}`.trim()}</p>
            <p className="truncate text-sm text-muted">{t('profile.settingsLink')}</p>
          </div>
          <ChevronRight className="size-5 text-muted transition group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>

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

        {user?.role === 'USER' && <ConsentSection />}
        {user?.role === 'USER' && <CoupleSection />}
        {user?.role === 'USER' && <ReminderSection />}
        <CalendarConnect />

        <PrivacySection />

        <Card className="flex flex-col gap-4">
          <SectionTitle>{t('settings.about')}</SectionTitle>
          <InstallAppCard />
          <p className="text-xs leading-relaxed text-muted">{t('common.disclaimer')}</p>
          <LegalLinks className="-my-2 flex flex-wrap items-center text-sm font-semibold text-primary" />
          <Button variant="secondary" onClick={() => void logout()} className="self-start">
            <LogOut className="size-4" /> {t('common.logout')}
          </Button>
        </Card>
      </div>
    </div>
  );
}
