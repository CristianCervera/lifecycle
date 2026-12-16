import { registerSW } from 'virtual:pwa-register';
import { initInstallPrompt, setUpdateAvailable } from './pwa';

/** Registers the service worker; a new version waits until the user taps «Update». */
export function registerPwa() {
  initInstallPrompt();
  if (!('serviceWorker' in navigator)) return;
  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh: () => setUpdateAvailable(() => updateSW(true)),
    onRegisteredSW(_url, registration) {
      // Look for new versions every hour while the app stays open (installed apps rarely reload)
      if (registration) setInterval(() => void registration.update().catch(() => {}), 60 * 60_000);
    },
  });
}
