import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ReminderSection } from '../components/ReminderSection';
import { mockApi, renderRoute, sessionFor, testUser } from '../test/utils';

const PUBLIC_KEY = 'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U';
let requestPermission: ReturnType<typeof vi.fn>;
let subscribe: ReturnType<typeof vi.fn>;

function installPush({ permission = 'default' as NotificationPermission, existing = false } = {}) {
  const sub = {
    endpoint: 'https://push.example.com/abc',
    options: { applicationServerKey: null },
    toJSON: () => ({ endpoint: 'https://push.example.com/abc', keys: { p256dh: 'p', auth: 'a' } }),
    unsubscribe: vi.fn(),
  };
  requestPermission = vi.fn(async () => 'granted');
  subscribe = vi.fn(async () => sub);
  vi.stubGlobal('Notification', Object.assign(function Notification() {}, { permission, requestPermission }));
  vi.stubGlobal('PushManager', function PushManager() {});
  const reg = { pushManager: { getSubscription: vi.fn(async () => (existing ? sub : null)), subscribe } };
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { ready: Promise.resolve(reg) } });
}

const settings = (over = {}) => ({ enabled: false, time: '21:00', timeZone: 'Europe/Madrid', devices: 0, ...over });

describe('<ReminderSection />', () => {
  const ua = navigator.userAgent;
  beforeEach(() => installPush());
  afterEach(() => {
    Object.defineProperty(navigator, 'userAgent', { configurable: true, value: ua });
    // @ts-expect-error cleanup of the test double
    delete navigator.serviceWorker;
  });

  it('asks for permission, registers the device and saves the reminder', async () => {
    const { calls } = mockApi({
      ...sessionFor(testUser()),
      'GET /reminders': () => ({ body: settings() }),
      'GET /push/public-key': () => ({ body: { publicKey: PUBLIC_KEY } }),
      'POST /push/subscriptions': () => ({ status: 201, body: { ok: true } }),
      'PUT /reminders': (body) => ({ body: settings({ ...(body as object), devices: 1 }) }),
    });
    renderRoute(<ReminderSection />);
    await userEvent.click(await screen.findByRole('switch', { name: /Remind me every day/ }));

    await waitFor(() => expect(calls.some((c) => c.method === 'PUT' && c.path === '/reminders')).toBe(true));
    expect(requestPermission).toHaveBeenCalled();
    expect(subscribe).toHaveBeenCalledWith(expect.objectContaining({ userVisibleOnly: true }));
    expect(calls.find((c) => c.path === '/push/subscriptions')?.body).toEqual({ endpoint: 'https://push.example.com/abc', keys: { p256dh: 'p', auth: 'a' } });
    expect(calls.find((c) => c.method === 'PUT')?.body).toMatchObject({ enabled: true, time: '21:00', timeZone: expect.any(String) });
    expect(await screen.findByText('Reminder set for 21:00')).toBeInTheDocument();
    expect(screen.getByLabelText('Time')).toHaveValue('21:00');
  });

  it('does not enable the reminder if permission is refused', async () => {
    const { calls } = mockApi({ ...sessionFor(testUser()), 'GET /reminders': () => ({ body: settings() }) });
    renderRoute(<ReminderSection />);
    requestPermission.mockResolvedValueOnce('denied');
    await userEvent.click(await screen.findByRole('switch', { name: /Remind me every day/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/blocked/);
    expect(calls.some((c) => c.method === 'PUT')).toBe(false);
  });

  it('explains how to install the app on an iPhone', async () => {
    Object.defineProperty(navigator, 'userAgent', { configurable: true, value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1' });
    mockApi({ ...sessionFor(testUser()), 'GET /reminders': () => ({ body: settings() }) });
    renderRoute(<ReminderSection />);
    expect(await screen.findByText(/once Lifecycle is on your Home Screen/)).toBeInTheDocument();
    expect(screen.getByText(/Add to Home Screen/)).toBeInTheDocument();
  });

  it('sends a test notification', async () => {
    installPush({ permission: 'granted', existing: true });
    mockApi({
      ...sessionFor(testUser()),
      'GET /reminders': () => ({ body: settings({ enabled: true, devices: 1 }) }),
      'POST /reminders/test': () => ({ body: { delivered: 1 } }),
    });
    renderRoute(<ReminderSection />);
    await userEvent.click(await screen.findByRole('button', { name: 'Send a test notification' }));
    expect(await screen.findByText('Test notification sent')).toBeInTheDocument();
  });
});
