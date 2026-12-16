import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CoupleSection } from '../components/CoupleSection';
import { mockApi, renderRoute, sessionFor, testUser } from '../test/utils';

const ana = { id: 'p1', firstName: 'Ana', lastName: 'Ruiz', email: 'ana@test.dev' };
const info = (over = {}) => ({ id: 'c1', status: 'PENDING', isRequester: false, ownsChart: false, partner: ana, createdAt: '', acceptedAt: null, ...over });

describe('<CoupleSection />', () => {
  it('links accounts with just the email', async () => {
    const { calls } = mockApi({
      ...sessionFor(testUser()),
      'GET /couple': () => ({ body: { couple: null, incoming: [] } }),
      'POST /couple/requests': () => ({ status: 201, body: { couple: info({ isRequester: true }) } }),
    });
    renderRoute(<CoupleSection />);
    expect(await screen.findByText('Linked accounts')).toBeInTheDocument();
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    await userEvent.type(await screen.findByLabelText('Email of the other account'), 'ana@test.dev');
    await userEvent.click(screen.getByRole('button', { name: 'Link account' }));
    await waitFor(() => expect(calls.some((c) => c.path === '/couple/requests')).toBe(true));
    expect(calls.find((c) => c.path === '/couple/requests')?.body).toEqual({ email: 'ana@test.dev' });
    expect(await screen.findByText('Request sent to ana@test.dev')).toBeInTheDocument();
  });

  it('accepts an incoming request', async () => {
    const { calls } = mockApi({
      ...sessionFor(testUser()),
      'GET /couple': () => ({ body: { couple: null, incoming: [info()] } }),
      'POST /couple/requests/c1/accept': () => ({ body: { couple: info({ status: 'ACCEPTED' }) } }),
    });
    renderRoute(<CoupleSection />);
    expect(await screen.findByText('Ana Ruiz wants to link their account with yours.')).toBeInTheDocument();
    expect(screen.getByText(/The shared chart will be Ana’s.*You will also share the chat with the same instructor/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Accept' }));
    await waitFor(() => expect(calls.some((c) => c.path === '/couple/requests/c1/accept')).toBe(true));
  });

  it('shows the linked account and lets either of them unlink', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const { calls } = mockApi({
      ...sessionFor(testUser()),
      'GET /couple': () => ({ body: { couple: info({ status: 'ACCEPTED', ownsChart: true }), incoming: [] } }),
      'DELETE /couple': () => ({ status: 204 }),
    });
    renderRoute(<CoupleSection />);
    expect(await screen.findByText('Account linked with Ana Ruiz')).toBeInTheDocument();
    expect(screen.getByText(/The shared chart is yours/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Unlink accounts' }));
    await waitFor(() => expect(calls.some((c) => c.method === 'DELETE' && c.path === '/couple')).toBe(true));
  });

  it('explains when the email has no account', async () => {
    mockApi({
      ...sessionFor(testUser()),
      'GET /couple': () => ({ body: { couple: null, incoming: [] } }),
      'POST /couple/requests': () => ({ status: 404, body: { error: { code: 'PARTNER_NOT_FOUND' } } }),
    });
    renderRoute(<CoupleSection />);
    await userEvent.type(await screen.findByLabelText('Email of the other account'), 'x@test.dev');
    await userEvent.click(screen.getByRole('button', { name: 'Link account' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('There is no active user account with that email.');
  });
});
