import { useSyncExternalStore } from 'react';
import { isIOS, isStandalone } from './push';

/** Chrome / Edge / Samsung Internet event that allows showing the install dialog from a button. */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function store<T>(initial: T) {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set(next: T) {
      value = next;
      listeners.forEach((l) => l());
    },
    subscribe(l: () => void) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}

const installEvent = store<BeforeInstallPromptEvent | null>(null);
const installed = store(false);
const needRefresh = store(false);
let applyUpdate: (() => Promise<void>) | null = null;

/** Listens to the browser install events. Called once at startup (before React renders). */
export function initInstallPrompt() {
  window.addEventListener('beforeinstallprompt', (e) => {
    // Keep the event so the app shows its own button instead of the mini-infobar
    e.preventDefault();
    // The browser only offers it when the app is not installed
    installed.set(false);
    installEvent.set(e as BeforeInstallPromptEvent);
  });
  window.addEventListener('appinstalled', () => {
    installEvent.set(null);
    installed.set(true);
  });
}

/** Called by the service worker registration when a new version is waiting. */
export function setUpdateAvailable(update: () => Promise<void>) {
  applyUpdate = update;
  needRefresh.set(true);
}

export function useInstallPrompt() {
  const event = useSyncExternalStore(installEvent.subscribe, installEvent.get, () => null);
  const justInstalled = useSyncExternalStore(installed.subscribe, installed.get, () => false);
  const standalone = justInstalled || isStandalone();
  return {
    /** Already running as an installed app. */
    standalone,
    /** The browser lets us open its install dialog. */
    canPrompt: !standalone && !!event,
    /** iPhone / iPad in Safari: install by hand from the Share menu. */
    iosManual: !standalone && isIOS(),
    async install() {
      if (!event) return false;
      await event.prompt();
      const { outcome } = await event.userChoice;
      installEvent.set(null);
      return outcome === 'accepted';
    },
  };
}

export function useAppUpdate() {
  const available = useSyncExternalStore(needRefresh.subscribe, needRefresh.get, () => false);
  return {
    available,
    update: () => applyUpdate?.(),
    dismiss: () => needRefresh.set(false),
  };
}

const onlineSubscribe = (l: () => void) => {
  window.addEventListener('online', l);
  window.addEventListener('offline', l);
  return () => {
    window.removeEventListener('online', l);
    window.removeEventListener('offline', l);
  };
};
export const useOnline = () => useSyncExternalStore(onlineSubscribe, () => navigator.onLine, () => true);

// Banner dismissal (per device): it comes back after 30 days
const DISMISS_KEY = 'lc-install-dismissed';
const DISMISS_MS = 30 * 86_400_000;
export function installBannerDismissed(now = Date.now()) {
  try {
    const at = Number(localStorage.getItem(DISMISS_KEY));
    return !!at && now - at < DISMISS_MS;
  } catch {
    return false;
  }
}
export function dismissInstallBanner(now = Date.now()) {
  try {
    localStorage.setItem(DISMISS_KEY, String(now));
  } catch {
    /* private mode */
  }
}
