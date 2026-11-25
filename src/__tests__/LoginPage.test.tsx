import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { LoginPage } from '../pages/auth/LoginPage';
import { mockApi, renderRoute, sessionFor, testUser } from '../test/utils';

describe('<LoginPage />', () => {
  it('shows a translated error with wrong credentials', async () => {
    mockApi({
      ...sessionFor(null),
      'POST /auth/login': () => ({ status: 401, body: { error: { code: 'INVALID_CREDENTIALS' } } }),
    });
    renderRoute(<LoginPage />, { path: '/login', route: '/login' });
    await userEvent.type(screen.getByLabelText('Email'), 'x@test.dev');
    await userEvent.type(screen.getByLabelText('Password'), 'bad');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect email or password.');
  });

  it('logs in and redirects', async () => {
    const { calls } = mockApi({
      ...sessionFor(null),
      'POST /auth/login': () => ({ body: { accessToken: 't', user: testUser() } }),
    });
    renderRoute(<LoginPage />, { path: '/login', route: '/login' });
    await userEvent.type(screen.getByLabelText('Email'), ' lucia@test.dev ');
    await userEvent.type(screen.getByLabelText('Password'), 'Secret123');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
    await waitFor(() => expect(screen.getByTestId('redirected')).toBeInTheDocument());
    expect(calls.find((c) => c.path === '/auth/login')?.body).toEqual({ email: 'lucia@test.dev', password: 'Secret123' });
  });
});
