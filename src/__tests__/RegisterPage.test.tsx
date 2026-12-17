import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { mockApi, renderRoute, sessionFor, testUser } from '../test/utils';

const fill = async (overrides: Partial<Record<'first' | 'email' | 'password' | 'confirm', string>> = {}) => {
  await userEvent.type(await screen.findByLabelText('First name'), overrides.first ?? 'Nuria');
  await userEvent.type(screen.getByLabelText('Email'), overrides.email ?? 'nuria@test.dev');
  await userEvent.type(screen.getByLabelText('Password'), overrides.password ?? 'Secreta123');
  await userEvent.type(screen.getByLabelText('Repeat password'), overrides.confirm ?? 'Secreta123');
};

describe('<RegisterPage />', () => {
  it('creates the account and enters the app', async () => {
    const { calls } = mockApi({
      ...sessionFor(null),
      'POST /auth/register': () => ({ status: 201, body: { accessToken: 't', user: testUser({ adminId: null }) } }),
    });
    renderRoute(<RegisterPage />, { path: '/register', route: '/register' });
    await fill();
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText('We need your consent to create the account.')).toBeInTheDocument();
    expect(screen.getByText('You must accept the terms and the privacy policy.')).toBeInTheDocument();
    expect(calls.some((c) => c.path === '/auth/register')).toBe(false);

    // The terms checkbox links to both legal pages (opened in a new tab so the form is kept)
    const terms = screen.getByRole('checkbox', { name: /I have read and accept the Terms and conditions/ });
    expect(screen.getByRole('link', { name: 'Terms and conditions' })).toHaveAttribute('href', '/terms');
    expect(screen.getByRole('link', { name: 'Privacy policy' })).toHaveAttribute('target', '_blank');
    await userEvent.click(terms);
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(calls.some((c) => c.path === '/auth/register')).toBe(false); // the health data consent is still missing

    await userEvent.click(screen.getByRole('checkbox', { name: /health data/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    await waitFor(() =>
      expect(calls.find((c) => c.path === '/auth/register')?.body).toMatchObject({ email: 'nuria@test.dev', password: 'Secreta123', firstName: 'Nuria', acceptTerms: true }),
    );
    expect(await screen.findByTestId('redirected')).toBeInTheDocument();
  });

  it('explains when the email already has an account', async () => {
    mockApi({ ...sessionFor(null), 'POST /auth/register': () => ({ status: 409, body: { error: { code: 'EMAIL_IN_USE' } } }) });
    renderRoute(<RegisterPage />, { path: '/register', route: '/register' });
    await fill();
    for (const box of screen.getAllByRole('checkbox')) await userEvent.click(box);
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('There is already an account with this email.');
  });
});
