import { useTranslation } from 'react-i18next';
import { ApiError } from '../lib/api';

/** Translates an API error code into a human message. */
export function useErrorMessage() {
  const { t, i18n } = useTranslation();
  return (error: unknown): string | null => {
    if (!error) return null;
    if (error instanceof ApiError) {
      const key = `errors.${error.code}`;
      return i18n.exists(key) ? t(key) : t('errors.generic');
    }
    if (error instanceof TypeError) return t('errors.network');
    return t('errors.generic');
  };
}
