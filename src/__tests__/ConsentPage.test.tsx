import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { RequireConsent } from '../auth/RequireConsent';
import { ConsentPage } from '../pages/user/ConsentPage';
import { AdminUserPage } from '../pages/admin/AdminUserPage';
import { mockApi, renderRoute, sessionFor, testUser } from '../test/utils';

const instructor = { id: 'a1', firstName: 'Inés', lastName: 'Gil' };
const signed = {
  id: 'c1',
  code: 'LC-ABCD-EFGH',
  status: 'SIGNED',
  signerName: 'LUCIA MARTIN - 12345678Z',
  signerSerial: 'IDCES-12345678Z',
  signerIssuer: 'AC FNMT Usuarios',
  certValidFrom: null,
  certValidTo: null,
  signedAt: '2026-12-16T10:00:00.000Z',
  uploadedAt: '2026-12-16T10:05:00.000Z',
  originalIntact: true,
  instructor,
};

describe('consent signed with a digital certificate', () => {
  it('leads the user to the consent page until it is signed', async () => {
    mockApi({ ...sessionFor(testUser()), 'GET /consent': () => ({ body: { required: true, instructor, current: null } }) });
    renderRoute(<RequireConsent />, { path: '/today', route: '/today' });
    expect(await screen.findByTestId('redirected')).toBeInTheDocument();
  });

  it('uploads the signed PDF and shows the signer, or explains why it was rejected', async () => {
    let state: object = { required: true, instructor, current: null };
    let attempt = 0;
    const { calls } = mockApi({
      ...sessionFor(testUser()),
      'GET /consent': () => ({ body: state }),
      'POST /consent': () => {
        if (++attempt === 1) return { status: 400, body: { error: { code: 'NOT_SIGNED' } } };
        state = { required: false, instructor, current: signed };
        return { status: 201, body: { consent: signed } };
      },
    });
    renderRoute(<ConsentPage />, { path: '/consent', route: '/consent' });

    expect(await screen.findByText(/Before you start with Inés Gil/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Get AutoFirma/ })).toHaveAttribute('href', expect.stringContaining('firmaelectronica.gob.es'));

    const input = screen.getByLabelText('Upload signed PDF');
    const pdf = new File(['%PDF-1.7'], 'consent.pdf', { type: 'application/pdf' });
    await userEvent.upload(input, pdf);
    expect(await screen.findByRole('alert')).toHaveTextContent('has no digital signature');

    await userEvent.upload(input, pdf);
    expect(await screen.findByText('LUCIA MARTIN - 12345678Z')).toBeInTheDocument();
    expect(screen.getByText('IDCES-12345678Z')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'View signed PDF' })).toBeInTheDocument();
    const upload = calls.find((c) => c.method === 'POST' && c.path === '/consent');
    expect(upload?.body).toBeInstanceOf(File);
  });

  it('the instructor sees the pending notice instead of the chart', async () => {
    const { calls } = mockApi({
      ...sessionFor(testUser({ id: 'a1', role: 'ADMIN', adminId: null })),
      'GET /admin/users/u1': () => ({ body: { user: testUser(), instructor, linkedAccount: null } }),
      'GET /admin/users/u1/consent': () => ({ body: { required: true, instructor, current: null, history: [] } }),
      'GET /admin/users/u1/chat': () => ({ body: { messages: [] } }),
      'GET /admin/users': () => ({ body: { users: [] } }),
    });
    renderRoute(<AdminUserPage />, { path: '/admin/users/:id', route: '/admin/users/u1' });
    expect(await screen.findByText(/hasn’t signed the consent/)).toBeInTheDocument();
    await waitFor(() => expect(calls.some((c) => c.path === '/admin/users/u1/chat')).toBe(true));
    expect(calls.some((c) => c.path.endsWith('/cycles'))).toBe(false);
  });
});
