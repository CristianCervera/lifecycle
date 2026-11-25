import { api } from './api';

export type PushSupport = 'supported' | 'unsupported' | 'ios-needs-install';

export const isIOS = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

/** Web Push needs a service worker; on iPhone/iPad it only works once the app is on the Home Screen. */
export function pushSupport(): PushSupport {
  if (isIOS() && !isStandalone()) return 'ios-needs-install';
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'unsupported';
  return 'supported';
}

function urlBase64ToUint8Array(base64: string) {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/** Service worker registration, or null if none becomes active (e.g. in development). */
async function registration(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null;
  return Promise.race([navigator.serviceWorker.ready, new Promise<null>((r) => setTimeout(() => r(null), 4000))]);
}

export async function currentSubscription(): Promise<PushSubscription | null> {
  const reg = await registration();
  return (await reg?.pushManager.getSubscription()) ?? null;
}

/**
 * Asks for permission (must run from a user gesture) and registers this device.
 * Returns the resulting permission.
 */
export async function subscribeThisDevice(): Promise<NotificationPermission> {
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return permission;
  const reg = await registration();
  if (!reg) throw new Error('NO_SERVICE_WORKER');
  const { publicKey } = await api.get<{ publicKey: string }>('/push/public-key');
  const key = urlBase64ToUint8Array(publicKey);
  let sub = await reg.pushManager.getSubscription();
  const currentKey = sub?.options.applicationServerKey ? new Uint8Array(sub.options.applicationServerKey) : null;
  if (sub && (!currentKey || currentKey.toString() !== key.toString())) {
    await sub.unsubscribe(); // created with another server key
    sub = null;
  }
  sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  const json = sub.toJSON();
  await api.post('/push/subscriptions', { endpoint: json.endpoint, keys: json.keys });
  return permission;
}

export async function unsubscribeThisDevice() {
  const sub = await currentSubscription();
  if (!sub) return;
  await api.delete('/push/subscriptions', { endpoint: sub.endpoint }).catch(() => undefined);
  await sub.unsubscribe();
}

/** Default time of the nightly reminder. */
export const DEFAULT_REMINDER_TIME = '20:00';
export const deviceTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Madrid';

/**
 * Asks for permission (call it from a tap), registers this device and turns on the
 * nightly reminder. Returns the resulting permission.
 */
export async function enableDailyReminder(time = DEFAULT_REMINDER_TIME): Promise<NotificationPermission> {
  const permission = await subscribeThisDevice();
  if (permission === 'granted') await api.put('/reminders', { enabled: true, time, timeZone: deviceTimeZone() });
  return permission;
}
