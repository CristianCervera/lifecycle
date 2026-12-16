import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { RefreshCw, WifiOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '../ui/Button';
import { useAppUpdate, useOnline } from '../../lib/pwa';

/** «No connection» pill and «new version available» card. */
export function PwaNotices() {
  const { t } = useTranslation();
  const online = useOnline();
  const update = useAppUpdate();
  const [updating, setUpdating] = useState(false);

  return (
    <>
      <AnimatePresence>
        {!online && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="pointer-events-none fixed inset-x-0 top-3 z-[91] flex justify-center px-4 pt-safe"
          >
            <p className="glass-strong flex max-w-md items-center gap-3 rounded-[1.5rem] px-4 py-3 text-sm font-semibold text-ink">
              <WifiOff className="size-4 shrink-0 text-accent" aria-hidden="true" />
              {t('pwa.offline')}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {update.available && (
          <motion.div
            role="alert"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="fixed inset-x-0 bottom-24 z-[91] flex justify-center px-4 lg:bottom-6"
          >
            <div className="glass-strong flex w-full max-w-md items-center gap-3 rounded-[1.5rem] p-3 pl-4">
              <RefreshCw className="size-5 shrink-0 text-primary" aria-hidden="true" />
              <p className="flex-1 text-sm font-semibold">{t('pwa.updateTitle')}</p>
              <Button variant="ghost" size="sm" onClick={update.dismiss}>
                {t('pwa.later')}
              </Button>
              <Button
                size="sm"
                loading={updating}
                onClick={() => {
                  setUpdating(true);
                  void update.update();
                }}
              >
                {t('pwa.update')}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
