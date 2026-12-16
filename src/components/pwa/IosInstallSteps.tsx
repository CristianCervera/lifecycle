import { Share, SquarePlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';

/** Safari on iPhone/iPad has no install button: the app is added from the Share menu. */
export function IosInstallSteps() {
  const { t } = useTranslation();
  return (
    <ol className="flex flex-col gap-1.5 rounded-[1.25rem] bg-primary-soft p-4 text-sm">
      <li className="flex items-center gap-2">
        1. {t('pwa.iosStep1')} <Share className="size-4 text-primary" aria-label={t('pwa.shareIcon')} />
      </li>
      <li className="flex items-center gap-2">
        2. {t('pwa.iosStep2')} <SquarePlus className="size-4 text-primary" aria-hidden="true" />
      </li>
      <li>3. {t('pwa.iosStep3')}</li>
    </ol>
  );
}
