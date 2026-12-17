import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LegalPage } from '../pages/LegalPage';
import { ProfilePage } from '../pages/ProfilePage';
import { mockApi, renderRoute, sessionFor, testUser } from '../test/utils';

// jsdom cannot decode images: the crop/compress step is tested in the browser
vi.mock('../lib/image', () => ({ squareImage: vi.fn(async (f: Blob) => new Blob([f], { type: 'image/webp' })) }));

describe('<ProfilePage />', () => {
  it('uploads, shows and removes the profile photo', async () => {
    const { calls } = mockApi({
      ...sessionFor(testUser()),
      'PUT /auth/me/avatar': () => ({ body: { user: testUser({ avatarPath: '/avatars/abc123abc123abc123abc1' }) } }),
      'DELETE /auth/me/avatar': () => ({ body: { user: testUser({ avatarPath: null }) } }),
    });
    const { container } = renderRoute(<ProfilePage />);
    expect(await screen.findByRole('heading', { name: 'Profile' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Remove photo' })).not.toBeInTheDocument();

    const file = new File(['x'], 'me.png', { type: 'image/png' });
    await userEvent.upload(screen.getByLabelText('Choose profile photo'), file);
    await waitFor(() => expect(calls.some((c) => c.method === 'PUT' && c.path === '/auth/me/avatar')).toBe(true));
    expect((calls.find((c) => c.method === 'PUT')!.body as Blob).type).toBe('image/webp');
    expect(await screen.findByText('Profile photo updated')).toBeInTheDocument();
    expect(container.querySelector('img')).toHaveAttribute('src', '/api/avatars/abc123abc123abc123abc1');

    await userEvent.click(screen.getByRole('button', { name: 'Remove photo' }));
    expect(await screen.findByText('Profile photo removed')).toBeInTheDocument();
    expect(container.querySelector('img')).toBeNull();
  });

  it('edits personal details', async () => {
    const { calls } = mockApi({
      ...sessionFor(testUser()),
      'PATCH /auth/me': (body) => ({ body: { user: testUser(body as object) } }),
    });
    renderRoute(<ProfilePage />);
    const card = (await screen.findByRole('heading', { name: 'Personal details' })).closest('div')!;
    const last = within(card).getByLabelText('Last name');
    await userEvent.clear(last);
    await userEvent.type(last, 'Martín Ruiz');
    await userEvent.click(within(card).getByRole('button', { name: /Save/ }));
    await waitFor(() => expect(calls.find((c) => c.method === 'PATCH')?.body).toEqual({ firstName: 'Lucía', lastName: 'Martín Ruiz' }));
  });
});

describe('<LegalPage />', () => {
  it('shows the privacy policy and links to the terms', async () => {
    mockApi(sessionFor(null));
    renderRoute(<LegalPage kind="privacy" />, { path: '/privacy', route: '/privacy' });
    expect(await screen.findByRole('heading', { level: 1, name: 'Privacy policy' })).toBeInTheDocument();
    const toc = screen.getByRole('navigation', { name: 'Contents' });
    expect(within(toc).getAllByRole('link').length).toBe(10);
    expect(screen.getByRole('heading', { name: '8. Cookies and storage on your device' })).toBeInTheDocument();
    expect(screen.getByText(/www\.aepd\.es/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Terms and conditions' })).toHaveAttribute('href', '/terms');
  });

  it('shows the terms', async () => {
    mockApi(sessionFor(null));
    renderRoute(<LegalPage kind="terms" />, { path: '/terms', route: '/terms' });
    expect(await screen.findByRole('heading', { level: 1, name: 'Terms and conditions' })).toBeInTheDocument();
    expect(screen.getByText(/is not a medical device/)).toBeInTheDocument();
  });
});
