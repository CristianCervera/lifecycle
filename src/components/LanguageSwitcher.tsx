import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth/AuthProvider';
import { useUpdateProfile } from '../hooks/queries';
import { currentLanguage, type Language } from '../i18n';
import { Segmented } from './ui/Choice';

/** EN / ES switch. When logged in, the preference is stored in the profile. */
export function LanguageSwitcher() {
  const { t, i18n } = useTranslation();
  const { user, setUser } = useAuth();
  const update = useUpdateProfile();

  const change = (lng: Language) => {
    void i18n.changeLanguage(lng);
    if (user && user.locale !== lng) {
      update.mutate({ locale: lng }, { onSuccess: ({ user: u }) => setUser(u) });
    }
  };

  return (
    <Segmented
      label={t('common.language')}
      value={currentLanguage()}
      onChange={change}
      options={[
        { value: 'es', label: 'ES' },
        { value: 'en', label: 'EN' },
      ]}
    />
  );
}
