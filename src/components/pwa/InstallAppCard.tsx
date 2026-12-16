import { CheckCircle2, Download, Smartphone } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '../ui/Button';
import { useToast } from '../ui/Toast';
import { useInstallPrompt } from '../../lib/pwa';
import { IosInstallSteps } from './IosInstallSteps';

/** «Install the app» block in Settings, adapted to the browser. */
export function InstallAppCard() {
  const { t } = useTranslation();
  const toast = useToast();
  const pwa = useInstallPrompt();

  if (pwa.standalone)
    return (
      <p className="flex gap-3 text-sm text-muted">
        <CheckCircle2 className="size-5 shrink-0 text-primary" /> {t('pwa.installed')}
      </p>
    );
  return (
    <div className="flex flex-col gap-3">
      <p className="flex gap-3 text-sm text-muted">
        <Smartphone className="size-5 shrink-0 text-primary" /> {pwa.canPrompt || pwa.iosManual ? t('pwa.why') : t('settings.install')}
      </p>
      {pwa.canPrompt && (
        <Button
          className="self-start"
          onClick={async () => {
            if (await pwa.install()) toast(t('pwa.thanks'), 'success');
          }}
        >
          <Download className="size-4" /> {t('pwa.install')}
        </Button>
      )}
      {pwa.iosManual && <IosInstallSteps />}
    </div>
  );
}
