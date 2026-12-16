import { QueryClient } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { vi } from 'vitest';
import { Providers } from '../providers';
import type { User } from '../lib/types';

type Handler = (body: unknown, url: URL) => { status?: number; body?: unknown } | undefined;

/**
 * Minimal fetch mock: `routes` maps "METHOD /path" to a handler.
 * Unmatched requests answer 404. Every call is recorded in `calls`.
 */
export function mockApi(routes: Record<string, Handler>) {
  const calls: { method: string; path: string; body: unknown }[] = [];
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), 'http://localhost');
    const method = (init?.method ?? 'GET').toUpperCase();
    const path = url.pathname.replace(/^\/api/, '');
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) : init?.body;
    calls.push({ method, path, body });
    const handler = routes[`${method} ${path}`];
    const res = handler?.(body, url) ?? { status: 404, body: { error: { code: 'NOT_FOUND' } } };
    const status = res.status ?? 200;
    return new Response(status === 204 ? null : JSON.stringify(res.body ?? {}), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  });
  vi.stubGlobal('fetch', fetchMock);
  return { calls, fetchMock };
}

export const testUser = (overrides: Partial<User> = {}): User => ({
  id: 'u1',
  email: 'lucia@test.dev',
  firstName: 'Lucía',
  lastName: 'Martín',
  role: 'USER',
  status: 'ACTIVE',
  locale: 'en',
  adminId: 'a1',
  lastLoginAt: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

/** Session restored through /auth/refresh so pages render as an authenticated user. */
export const sessionFor = (user: User | null) => ({
  'POST /auth/refresh': () => (user ? { body: { accessToken: 'token', user } } : { status: 401, body: { error: { code: 'NO_REFRESH_TOKEN' } } }),
});

export function renderRoute(ui: ReactElement, { path = '/', route = '/' }: { path?: string; route?: string } = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(
    <MemoryRouter initialEntries={[route]}>
      <Providers client={client}>
        <Routes>
          <Route path={path} element={ui} />
          <Route path="*" element={<div data-testid="redirected" />} />
        </Routes>
      </Providers>
    </MemoryRouter>,
  );
}
