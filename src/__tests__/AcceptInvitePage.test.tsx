import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AcceptInvitePage } from '../pages/auth/AcceptInvitePage';
import { mockApi, renderRoute, sessionFor, testUser } from '../test/utils';

describe('<AcceptInvitePage />', () => {
  it('validates the password and completes the registration', async () => {
    const { calls } = mockApi({
      ...sessionFor(null),
      'GET /auth/invitations/tok123': () => ({ body: { email: 'new@test.dev', firstName: 'Ana', lastName: '', locale: 'en' } }),
      'POST /auth/invitations/tok123/accept': () => ({ body: { accessToken: 't', user: testUser() } }),
    });
    renderRoute(<AcceptInvitePage />, { path: '/invite/:token', route: '/invite/tok123' });
    expect(await screen.findByDisplayValue('new@test.dev')).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Password'), 'short');
    await userEvent.click(screen.getByRole('button', { name: 'Create my account' }));
    expect(screen.getByText('At least 8 characters, with letters and numbers')).toBeInTheDocument();

    await userEvent.clear(screen.getByLabelText('Password'));
    await userEvent.type(screen.getByLabelText('Password'), 'Secret123');
    await userEvent.type(screen.getByLabelText('Repeat password'), 'Secret123');
    await userEvent.type(screen.getByLabelText('Last name'), 'Ruiz');
    await userEvent.click(screen.getByRole('button', { name: 'Create my account' }));

    await waitFor(() => expect(screen.getByTestId('redirected')).toBeInTheDocument());
    expect(calls.find((c) => c.path.endsWith('/accept'))?.body).toEqual({ password: 'Secret123', firstName: 'Ana', lastName: 'Ruiz', locale: 'en' });
  });

  it('explains when the invitation expired', async () => {
    mockApi({ ...sessionFor(null), 'GET /auth/invitations/old': () => ({ status: 410, body: { error: { code: 'INVITATION_EXPIRED' } } }) });
    renderRoute(<AcceptInvitePage />, { path: '/invite/:token', route: '/invite/old' });
    expect(await screen.findByRole('alert')).toHaveTextContent(/expired/);
  });
});
