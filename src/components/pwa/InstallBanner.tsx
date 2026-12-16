import { useState } from 'react';
import { Download, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { useToast } from '../ui/Toast';
import { dismissInstallBanner, installBannerDismissed, useInstallPrompt } from '../../lib/pwa';
import { IosInstallSteps } from './IosInstallSteps';

/** Suggests installing the app (until it is installed or dismissed for 30 days). */
export function InstallBanner() {
  const { t } = useTranslation();
  const toast = useToast();
  const pwa = useInstallPrompt();
  const [hidden, setHidden] = useState(installBannerDismissed);
  const [iosOpen, setIosOpen] = useState(false);

  if (hidden || (!pwa.canPrompt && !pwa.iosManual)) return null;

  const dismiss = () => {
    dismissInstallBanner();
    setHidden(true);
  };
  const install = async () => {
    if (pwa.iosManual) return setIosOpen(true);
    if (await pwa.install()) toast(t('pwa.thanks'), 'success');
  };

  return (
    <>
      <aside aria-label={t('pwa.bannerLabel')} className="glass-card mb-5 flex items-center gap-3 rounded-[1.5rem] p-3 pl-4">
        <img src="/pwa-192.png" alt="" className="hidden size-11 shrink-0 rounded-xl min-[400px]:block" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold">{t('pwa.bannerTitle')}</p>
          <p className="text-xs text-muted">{t('pwa.bannerText')}</p>
        </div>
        <Button size="sm" onClick={() => void install()}>
          <Download className="size-4" /> {t('pwa.installShort')}
        </Button>
        <button type="button" onClick={dismiss} aria-label={t('pwa.notNow')} className="grid size-11 shrink-0 place-items-center rounded-full text-muted hover:text-ink">
          <X className="size-4.5" />
        </button>
      </aside>
      <Dialog open={iosOpen} onClose={() => setIosOpen(false)} title={t('pwa.iosTitle')}>
        <div className="flex flex-col gap-4">
          <IosInstallSteps />
          <Button onClick={() => setIosOpen(false)} className="self-end">
            {t('notifPrompt.gotIt')}
          </Button>
        </div>
      </Dialog>
    </>
  );
}
