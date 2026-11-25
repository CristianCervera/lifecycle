import { useSyncExternalStore } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { slowRequests } from '../lib/api';
import { Spinner } from './ui/Spinner';

/** Shown while a request takes more than a few seconds (typically the server waking up). */
export function SlowServerNotice() {
  const { t } = useTranslation();
  const slow = useSyncExternalStore(slowRequests.subscribe, slowRequests.isSlow, () => false);
  return (
    <AnimatePresence>
      {slow && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          className="pointer-events-none fixed inset-x-0 top-3 z-[90] flex justify-center px-4 pt-safe"
        >
          <p className="glass-strong flex max-w-md items-center gap-3 rounded-[1.5rem] px-4 py-3 text-sm font-semibold text-ink">
            <Spinner className="size-4 shrink-0 text-primary" />
            {t('common.slowServer')}
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
