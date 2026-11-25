import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { PrivacySection } from '../components/PrivacySection';
import { mockApi, renderRoute, sessionFor, testUser } from '../test/utils';

describe('<PrivacySection />', () => {
  it('deletes the account after confirming the password', async () => {
    const { calls } = mockApi({
      ...sessionFor(testUser()),
      'DELETE /auth/me': (body) =>
        (body as { password: string }).password === 'Secret123'
          ? { status: 204 }
          : { status: 400, body: { error: { code: 'INVALID_CURRENT_PASSWORD' } } },
    });
    renderRoute(<PrivacySection />);
    await userEvent.click(await screen.findByRole('button', { name: 'Delete my account' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.type(within(dialog).getByLabelText('Password'), 'wrong');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete permanently' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Your current password is incorrect.');

    await userEvent.clear(within(dialog).getByLabelText('Password'));
    await userEvent.type(within(dialog).getByLabelText('Password'), 'Secret123');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete permanently' }));
    await waitFor(() => expect(calls.filter((c) => c.method === 'DELETE')).toHaveLength(2));
  });

  it('hides account deletion for administrators', async () => {
    mockApi(sessionFor(testUser({ role: 'ADMIN' })));
    renderRoute(<PrivacySection />);
    expect(await screen.findByRole('button', { name: 'Download my data' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete my account' })).not.toBeInTheDocument();
  });
});
