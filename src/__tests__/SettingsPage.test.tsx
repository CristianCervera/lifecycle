import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SettingsPage } from '../pages/SettingsPage';
import { mockApi, renderRoute, sessionFor, testUser } from '../test/utils';

describe('<SettingsPage />', () => {
  it('users do not set their Basic Infertile Pattern (their instructor does)', async () => {
    mockApi({
      ...sessionFor(testUser()),
      'GET /couple': () => ({ body: { couple: null, incoming: [] } }),
      'GET /reminders': () => ({ body: { enabled: false, time: '20:00', timeZone: 'Europe/Madrid', devices: 0 } }),
    });
    renderRoute(<SettingsPage />);
    expect(await screen.findByRole('heading', { name: 'Settings' })).toBeInTheDocument();
    expect(await screen.findByText('Linked accounts')).toBeInTheDocument();
    expect(screen.queryByText('Basic Infertile Pattern (BIP)')).not.toBeInTheDocument();
  });
});
