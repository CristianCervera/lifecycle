import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage';
import { mockApi, renderRoute, sessionFor, testUser } from '../test/utils';

const admin = testUser({ id: 'a1', role: 'ADMIN', firstName: 'Ana', email: 'ana@test.dev' });
const users = [
  { ...testUser(), instructor: null, assignedUsers: null, lastObservation: null, currentCycle: { startDate: '2026-03-01', day: 12, peakDate: null, todayStamp: 'WHITE' } },
  { ...testUser({ id: 'u2', firstName: 'Claire', lastName: 'Dubois', email: 'claire@test.dev', status: 'PENDING' }), instructor: null, assignedUsers: null, lastObservation: null, currentCycle: null },
];

describe('<AdminDashboardPage />', () => {
  it('lists, filters and creates users', async () => {
    const { calls } = mockApi({
      ...sessionFor(admin),
      'GET /admin/stats': () => ({ body: { totalUsers: 2, activeUsers: 1, pendingUsers: 1, disabledUsers: 0, chartingThisWeek: 1 } }),
      'GET /admin/users': () => ({ body: { users } }),
      'POST /admin/users': (body) => ({ status: 201, body: { user: { ...testUser(), ...(body as object) } } }),
    });
    renderRoute(<AdminDashboardPage />, { path: '/admin', route: '/admin' });

    expect(await screen.findByText('Lucía Martín')).toBeInTheDocument();
    expect(screen.getByText('Cycle day 12')).toBeInTheDocument();

    await userEvent.type(screen.getByPlaceholderText('Search by name or email'), 'claire');
    expect(screen.queryByText('Lucía Martín')).not.toBeInTheDocument();
    expect(screen.getByText('Claire Dubois')).toBeInTheDocument();

    await userEvent.click(screen.getAllByRole('button', { name: /Create user/ })[0]!);
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Create account' }));
    expect(within(dialog).getByText('Enter a valid email')).toBeInTheDocument();

    await userEvent.type(within(dialog).getByLabelText('Email'), 'nueva@test.dev');
    await userEvent.type(within(dialog).getByLabelText('First name'), 'Nuria');
    await userEvent.type(within(dialog).getByLabelText('Initial password'), 'Inicial123');
    await userEvent.selectOptions(within(dialog).getByLabelText('Email language'), 'es');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Create account' }));

    await waitFor(() => expect(calls.some((c) => c.method === 'POST' && c.path === '/admin/users')).toBe(true));
    expect(calls.find((c) => c.method === 'POST' && c.path === '/admin/users')?.body).toEqual({
      email: 'nueva@test.dev',
      firstName: 'Nuria',
      lastName: '',
      locale: 'es',
      password: 'Inicial123',
    });
    expect(await screen.findByText('Account created: nueva@test.dev')).toBeInTheDocument();
  });

  it('the administrator creates instructors (not administrators)', async () => {
    const superadmin = testUser({ id: 's1', role: 'SUPERADMIN', firstName: 'Sara', email: 'sara@test.dev' });
    const { calls } = mockApi({
      ...sessionFor(superadmin),
      'GET /admin/stats': () => ({ body: { totalUsers: 2, activeUsers: 1, pendingUsers: 1, disabledUsers: 0, chartingThisWeek: 1 } }),
      'GET /admin/users': () => ({ body: { users } }),
      'GET /admin/instructors': () => ({ body: { instructors: [] } }),
      'POST /admin/users': (body) => ({ status: 201, body: { user: { ...testUser(), ...(body as object) } } }),
    });
    renderRoute(<AdminDashboardPage />, { path: '/admin', route: '/admin' });

    await userEvent.click(await screen.findByRole('button', { name: 'Create user or instructor' }));
    const dialog = await screen.findByRole('dialog', { name: 'New user' });
    const roles = within(dialog).getByRole('radiogroup', { name: 'Role' });
    expect(within(roles).getAllByRole('radio').map((r) => r.textContent)).toEqual([expect.stringContaining('User'), expect.stringContaining('Instructor')]);
    expect(within(roles).queryByText(/Administrator/)).not.toBeInTheDocument();

    await userEvent.click(within(roles).getByRole('radio', { name: /Instructor/ }));
    expect(screen.getByRole('dialog', { name: 'New instructor' })).toBeInTheDocument();
    await userEvent.type(within(dialog).getByLabelText('Email'), 'ines@test.dev');
    await userEvent.type(within(dialog).getByLabelText('First name'), 'Inés');
    await userEvent.type(within(dialog).getByLabelText('Initial password'), 'Inicial123');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Create account' }));
    await waitFor(() => expect(calls.find((c) => c.method === 'POST' && c.path === '/admin/users')?.body).toMatchObject({ email: 'ines@test.dev', role: 'ADMIN' }));
  });

  it('shows the API error when the email already exists', async () => {
    mockApi({
      ...sessionFor(admin),
      'GET /admin/stats': () => ({ body: { totalUsers: 0, activeUsers: 0, pendingUsers: 0, disabledUsers: 0, chartingThisWeek: 0 } }),
      'GET /admin/users': () => ({ body: { users: [] } }),
      'POST /admin/users': () => ({ status: 409, body: { error: { code: 'EMAIL_IN_USE' } } }),
    });
    renderRoute(<AdminDashboardPage />, { path: '/admin', route: '/admin' });
    expect(await screen.findByText('You have no users yet. Create the first one or add someone already registered to your tutoring.')).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole('button', { name: /Create user/ })[0]!);
    const dialog = await screen.findByRole('dialog');
    await userEvent.type(within(dialog).getByLabelText('Email'), 'dup@test.dev');
    await userEvent.type(within(dialog).getByLabelText('First name'), 'Dup');
    await userEvent.type(within(dialog).getByLabelText('Initial password'), 'Inicial123');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Create account' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('There is already an account with this email.');
  });
});

describe('<UserFormDialog /> password', () => {
  it('requires a strong initial password and can generate one', async () => {
    const { calls } = mockApi({
      ...sessionFor(admin),
      'GET /admin/stats': () => ({ body: { totalUsers: 0, activeUsers: 0, pendingUsers: 0, disabledUsers: 0, chartingThisWeek: 0 } }),
      'GET /admin/users': () => ({ body: { users: [] } }),
      'POST /admin/users': (body) => ({ status: 201, body: { user: { ...testUser(), ...(body as object) }, emailSent: true } }),
    });
    renderRoute(<AdminDashboardPage />, { path: '/admin', route: '/admin' });
    await userEvent.click((await screen.findAllByRole('button', { name: /Create user/ }))[0]!);
    const dialog = await screen.findByRole('dialog', { name: 'New user' });
    await userEvent.type(within(dialog).getByLabelText('Email'), 'x@test.dev');
    await userEvent.type(within(dialog).getByLabelText('First name'), 'X');
    await userEvent.type(within(dialog).getByLabelText('Initial password'), 'short');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Create account' }));
    expect(within(dialog).getByText(/at least 8 characters/i)).toBeInTheDocument();
    expect(calls.some((c) => c.method === 'POST' && c.path === '/admin/users')).toBe(false);

    await userEvent.click(within(dialog).getByRole('button', { name: 'Generate password' }));
    const field = within(dialog).getByLabelText('Initial password') as HTMLInputElement;
    expect(field).toHaveAttribute('type', 'text'); // visible, to hand it over
    expect(field.value).toMatch(/^(?=.*[A-Za-z])(?=.*\d).{12}$/);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Create account' }));
    await waitFor(() => expect(calls.find((c) => c.method === 'POST' && c.path === '/admin/users')?.body).toMatchObject({ email: 'x@test.dev', password: field.value }));
  });
});
