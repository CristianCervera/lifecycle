import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NotificationPrompt } from '../components/NotificationPrompt';
import { mockApi, renderRoute, sessionFor, testUser } from '../test/utils';

const PUBLIC_KEY = 'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U';
let requestPermission: ReturnType<typeof vi.fn>;

function installPush({ permission = 'default' as NotificationPermission, existing = false } = {}) {
  const sub = {
    endpoint: 'https://push.example.com/abc',
    options: { applicationServerKey: null },
    toJSON: () => ({ endpoint: 'https://push.example.com/abc', keys: { p256dh: 'p', auth: 'a' } }),
    unsubscribe: vi.fn(),
  };
  requestPermission = vi.fn(async () => 'granted');
  vi.stubGlobal('Notification', Object.assign(function Notification() {}, { permission, requestPermission }));
  vi.stubGlobal('PushManager', function PushManager() {});
  const reg = { pushManager: { getSubscription: vi.fn(async () => (existing ? sub : null)), subscribe: vi.fn(async () => sub) } };
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { ready: Promise.resolve(reg) } });
}

const api = (reminders = { enabled: false, time: '20:00', timeZone: 'Europe/Madrid', devices: 0 }, user = testUser()) => ({
  ...sessionFor(user),
  'GET /reminders': () => ({ body: reminders }),
  'GET /push/public-key': () => ({ body: { publicKey: PUBLIC_KEY } }),
  'POST /push/subscriptions': () => ({ status: 201, body: { ok: true } }),
  'PUT /reminders': (body: unknown) => ({ body: { ...(body as object), devices: 1 } }),
});

describe('<NotificationPrompt /> (first time in the app)', () => {
  const ua = navigator.userAgent;
  beforeEach(() => installPush());
  afterEach(() => {
    Object.defineProperty(navigator, 'userAgent', { configurable: true, value: ua });
    // @ts-expect-error cleanup of the test double
    delete navigator.serviceWorker;
  });

  it('offers the nightly reminder at 20:00 and turns it on when allowed', async () => {
    const { calls } = mockApi(api());
    renderRoute(<NotificationPrompt />);
    const dialog = await screen.findByRole('dialog', { name: 'Never forget to chart' }, { timeout: 3000 });
    expect(dialog).toHaveTextContent('every night at 20:00');

    await userEvent.click(screen.getByRole('button', { name: /Allow notifications/ }));
    await waitFor(() => expect(calls.some((c) => c.method === 'PUT' && c.path === '/reminders')).toBe(true));
    expect(requestPermission).toHaveBeenCalled();
    expect(calls.find((c) => c.path === '/push/subscriptions')).toBeTruthy();
    expect(calls.find((c) => c.method === 'PUT')?.body).toMatchObject({ enabled: true, time: '20:00', timeZone: expect.any(String) });
    expect(await screen.findByText('We will remind you every night at 20:00')).toBeInTheDocument();
    expect(localStorage.getItem('lc-notif-prompt:u1')).not.toBeNull();
  });

  it('«Not now» closes it and it is not asked again on this device', async () => {
    mockApi(api());
    const { unmount } = renderRoute(<NotificationPrompt />);
    await userEvent.click(await screen.findByRole('button', { name: 'Not now' }, { timeout: 3000 }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    unmount();
    renderRoute(<NotificationPrompt />);
    await new Promise((r) => setTimeout(r, 1300));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('is not shown when the reminder is already on for this device', async () => {
    installPush({ permission: 'granted', existing: true });
    mockApi(api({ enabled: true, time: '20:00', timeZone: 'Europe/Madrid', devices: 1 }));
    renderRoute(<NotificationPrompt />);
    await new Promise((r) => setTimeout(r, 1300));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('is not shown to administrators', async () => {
    mockApi(api(undefined, testUser({ role: 'ADMIN' })));
    renderRoute(<NotificationPrompt />);
    await new Promise((r) => setTimeout(r, 1300));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('on an iPhone without the app installed it explains how to install it', async () => {
    Object.defineProperty(navigator, 'userAgent', { configurable: true, value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1' });
    mockApi(api());
    renderRoute(<NotificationPrompt />);
    expect(await screen.findByText(/once Lifecycle is on your Home Screen/, undefined, { timeout: 3000 })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Allow notifications/ })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Got it' }));
  });
});
