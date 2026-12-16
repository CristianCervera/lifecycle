import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { InstallAppCard } from '../components/pwa/InstallAppCard';
import { InstallBanner } from '../components/pwa/InstallBanner';
import { PwaNotices } from '../components/pwa/PwaNotices';
import { ToastProvider } from '../components/ui/Toast';
import { initInstallPrompt, setUpdateAvailable } from '../lib/pwa';

const wrap = (ui: React.ReactNode) => render(<ToastProvider>{ui}</ToastProvider>);

function fireInstallPrompt(outcome: 'accepted' | 'dismissed' = 'accepted') {
  const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
    prompt: vi.fn(async () => {}),
    userChoice: Promise.resolve({ outcome }),
  });
  act(() => void window.dispatchEvent(event));
  return event;
}

beforeAll(() => initInstallPrompt());
afterEach(() => {
  localStorage.clear();
  act(() => void window.dispatchEvent(new Event('appinstalled')));
  vi.restoreAllMocks();
});

describe('PWA', () => {
  it('the banner opens the browser install dialog and can be dismissed for a while', async () => {
    const { unmount } = wrap(<InstallBanner />);
    expect(screen.queryByRole('complementary', { name: 'Install the app' })).not.toBeInTheDocument();
    const event = fireInstallPrompt();
    expect(event.defaultPrevented).toBe(true);
    await userEvent.click(screen.getByRole('button', { name: 'Install' }));
    expect(event.prompt).toHaveBeenCalled();
    expect(await screen.findByText('Lifecycle has been installed!')).toBeInTheDocument();
    unmount();
  });

  it('«Not now» hides the banner on this device', async () => {
    fireInstallPrompt();
    const first = wrap(<InstallBanner />);
    await userEvent.click(screen.getByRole('button', { name: 'Not now' }));
    expect(screen.queryByRole('complementary', { name: 'Install the app' })).not.toBeInTheDocument();
    first.unmount();
    wrap(<InstallBanner />);
    expect(screen.queryByRole('complementary', { name: 'Install the app' })).not.toBeInTheDocument();
  });

  it('settings shows the install button, or that the app is installed', async () => {
    wrap(<InstallAppCard />);
    fireInstallPrompt();
    expect(screen.getByRole('button', { name: 'Install Lifecycle' })).toBeInTheDocument();
    act(() => void window.dispatchEvent(new Event('appinstalled')));
    expect(screen.getByText('You are using Lifecycle as an installed app.')).toBeInTheDocument();
  });

  it('shows the offline notice and the new version card', async () => {
    wrap(<PwaNotices />);
    const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    act(() => void window.dispatchEvent(new Event('offline')));
    expect(screen.getByText(/You are offline/)).toBeInTheDocument();
    online.mockReturnValue(true);
    act(() => void window.dispatchEvent(new Event('online')));
    await waitFor(() => expect(screen.queryByText(/You are offline/)).not.toBeInTheDocument());

    const update = vi.fn(async () => {});
    act(() => setUpdateAvailable(update));
    await userEvent.click(screen.getByRole('button', { name: 'Update' }));
    expect(update).toHaveBeenCalled();
  });
});
