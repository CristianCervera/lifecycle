import { render, screen } from '@testing-library/react';
import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router';
import { RequireAuth } from '../auth/guards';
import { Providers } from '../providers';
import { mockApi, sessionFor, testUser } from '../test/utils';

function renderGuarded(route: string) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <Providers client={new QueryClient()}>
        <Routes>
          <Route path="/login" element={<p>login page</p>} />
          <Route path="/today" element={<p>user home</p>} />
          <Route element={<RequireAuth roles={["ADMIN", "SUPERADMIN"]} />}>
            <Route path="/admin" element={<p>admin area</p>} />
          </Route>
        </Routes>
      </Providers>
    </MemoryRouter>,
  );
}

describe('route guards', () => {
  it('sends anonymous visitors to the login', async () => {
    mockApi(sessionFor(null));
    renderGuarded('/admin');
    expect(await screen.findByText('login page')).toBeInTheDocument();
  });

  it('keeps regular users out of the admin area', async () => {
    mockApi(sessionFor(testUser()));
    renderGuarded('/admin');
    expect(await screen.findByText('user home')).toBeInTheDocument();
  });

  it('lets superadmins in', async () => {
    mockApi(sessionFor(testUser({ role: 'SUPERADMIN' })));
    renderGuarded('/admin');
    expect(await screen.findByText('admin area')).toBeInTheDocument();
  });

  it('lets admins in', async () => {
    mockApi(sessionFor(testUser({ role: 'ADMIN' })));
    renderGuarded('/admin');
    expect(await screen.findByText('admin area')).toBeInTheDocument();
  });
});
