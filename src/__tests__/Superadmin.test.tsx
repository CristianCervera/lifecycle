import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage';
import { UserFormDialog } from '../pages/admin/UserFormDialog';
import { mockApi, renderRoute, sessionFor, testUser } from '../test/utils';

const superadmin = testUser({ id: 's1', role: 'SUPERADMIN', firstName: 'Sara', email: 'sara@test.dev' });
const stats = { totalUsers: 3, activeUsers: 3, pendingUsers: 0, disabledUsers: 0, totalAdmins: 1, totalRegularUsers: 2, chartingThisWeek: 1 };
const instructor = { ...testUser({ id: 'a1', role: 'ADMIN', firstName: 'Inés', lastName: 'Gil', email: 'ines@test.dev' }), instructor: null, assignedUsers: 2, lastObservation: null, currentCycle: null };
const pupil = { ...testUser({ id: 'u1' }), instructor: { id: 'a1', firstName: 'Inés', lastName: 'Gil' }, assignedUsers: null, lastObservation: null, currentCycle: null };

describe('superadmin', () => {
  it('sees every account with roles and instructors, and filters by role', async () => {
    mockApi({
      ...sessionFor(superadmin),
      'GET /admin/stats': () => ({ body: stats }),
      'GET /admin/users': () => ({ body: { users: [instructor, pupil] } }),
    });
    renderRoute(<AdminDashboardPage />, { path: '/admin', route: '/admin' });
    expect(await screen.findByRole('heading', { name: 'User management' })).toBeInTheDocument();
    expect(await screen.findByText('Inés Gil')).toBeInTheDocument();
    expect(screen.getByText('2 assigned users')).toBeInTheDocument();
    // The ADMIN role is shown as «Instructor»
    expect(screen.getAllByText('Instructor').length).toBeGreaterThan(0);
    expect(screen.queryByText('Administrator')).not.toBeInTheDocument();
    expect(screen.getByText('Instructor: Inés Gil')).toBeInTheDocument();

    await userEvent.selectOptions(screen.getByLabelText('Role'), 'ADMIN');
    expect(screen.queryByText('Lucía Martín')).not.toBeInTheDocument();
    expect(screen.getByText('Inés Gil')).toBeInTheDocument();
  });

  it('creates a user assigned to an instructor', async () => {
    const { calls } = mockApi({
      ...sessionFor(superadmin),
      'GET /admin/instructors': () => ({ body: { instructors: [{ id: 'a1', firstName: 'Inés', lastName: 'Gil', email: 'ines@test.dev', role: 'ADMIN', status: 'ACTIVE' }] } }),
      'POST /admin/users': (body) => ({ status: 201, body: { user: { ...testUser(), ...(body as object) }, emailSent: true } }),
    });
    renderRoute(<UserFormDialog open onClose={() => {}} />);
    const dialog = await screen.findByRole('dialog');
    await userEvent.type(within(dialog).getByLabelText('Email'), 'new@test.dev');
    await userEvent.type(within(dialog).getByLabelText('First name'), 'Nora');
    await userEvent.type(within(dialog).getByLabelText('Initial password'), 'Inicial123');
    await waitFor(() => expect(within(dialog).getByRole('option', { name: 'Inés Gil' })).toBeInTheDocument());
    await userEvent.selectOptions(within(dialog).getByLabelText('Instructor'), 'a1');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Create account' }));
    await waitFor(() => expect(calls.some((c) => c.method === 'POST' && c.path === '/admin/users')).toBe(true));
    expect(calls.find((c) => c.method === 'POST' && c.path === '/admin/users')?.body).toMatchObject({ email: 'new@test.dev', firstName: 'Nora', role: 'USER', adminId: 'a1' });
  });

  it('creates an administrator without instructor', async () => {
    const { calls } = mockApi({
      ...sessionFor(superadmin),
      'GET /admin/instructors': () => ({ body: { instructors: [] } }),
      'POST /admin/users': (body) => ({ status: 201, body: { user: { ...testUser(), ...(body as object) }, emailSent: true } }),
    });
    renderRoute(<UserFormDialog open onClose={() => {}} />);
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('radio', { name: /^Instructor/ }));
    expect(within(dialog).queryByLabelText('Instructor')).not.toBeInTheDocument();
    await userEvent.type(within(dialog).getByLabelText('Email'), 'inst@test.dev');
    await userEvent.type(within(dialog).getByLabelText('First name'), 'Iván');
    await userEvent.type(within(dialog).getByLabelText('Initial password'), 'Inicial123');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Create account' }));
    await waitFor(() => expect(calls.some((c) => c.method === 'POST' && c.path === '/admin/users')).toBe(true));
    const body = calls.find((c) => c.method === 'POST' && c.path === '/admin/users')?.body as Record<string, unknown>;
    expect(body).toMatchObject({ role: 'ADMIN' });
    expect(body).not.toHaveProperty('adminId');
  });

  it('edits only the fields that changed', async () => {
    const { calls } = mockApi({
      ...sessionFor(superadmin),
      'GET /admin/instructors': () => ({ body: { instructors: [] } }),
      'PATCH /admin/users/u1': (body) => ({ body: { user: { ...testUser(), ...(body as object) } } }),
    });
    renderRoute(<UserFormDialog open onClose={() => {}} user={testUser({ id: 'u1' })} />);
    const dialog = await screen.findByRole('dialog', { name: 'Edit Lucía' });
    const email = within(dialog).getByLabelText('Email');
    await userEvent.clear(email);
    await userEvent.type(email, 'lucia.m@test.dev');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(calls.some((c) => c.method === 'PATCH')).toBe(true));
    expect(calls.find((c) => c.method === 'PATCH')?.body).toEqual({ email: 'lucia.m@test.dev' });
  });

  it('sets a new password for the user', async () => {
    const { calls } = mockApi({
      ...sessionFor(superadmin),
      'GET /admin/instructors': () => ({ body: { instructors: [] } }),
      'PATCH /admin/users/u1': (body) => ({ body: { user: { ...testUser(), ...(body as object) } } }),
    });
    renderRoute(<UserFormDialog open onClose={() => {}} user={testUser({ id: 'u1' })} />);
    const dialog = await screen.findByRole('dialog', { name: 'Edit Lucía' });
    await userEvent.type(within(dialog).getByLabelText('New password (optional)'), 'Cambiada123');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(calls.find((c) => c.method === 'PATCH')?.body).toEqual({ password: 'Cambiada123' }));
    expect(await screen.findByText('Password updated')).toBeInTheDocument();
  });
});

describe('administrator (instructor)', () => {
  it('cannot choose role or instructor', async () => {
    mockApi(sessionFor(testUser({ id: 'a1', role: 'ADMIN' })));
    renderRoute(<UserFormDialog open onClose={() => {}} />);
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).queryByRole('radiogroup', { name: 'Role' })).not.toBeInTheDocument();
    expect(within(dialog).queryByLabelText('Instructor')).not.toBeInTheDocument();
  });
});
