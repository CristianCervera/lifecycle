import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AdminUserPage } from '../pages/admin/AdminUserPage';
import type { Cycle, CycleDay } from '../lib/types';
import { mockApi, renderRoute, sessionFor, testUser } from '../test/utils';

const day = (date: string, dayOfCycle: number): CycleDay => ({
  date,
  dayOfCycle,
  observation: null,
  stamp: 'NONE',
  fertility: 'UNKNOWN' as CycleDay['fertility'],
  phase: 'PRE_PEAK',
  rule: 'NONE' as CycleDay['rule'],
  symbol: null,
  suggestedSymbol: null,
  isPeak: false,
  peakCount: null,
  changeCount: null,
});
const cycle: Cycle = {
  index: 1,
  startDate: '2026-12-01',
  endDate: '2026-12-02',
  length: 2,
  incompleteStart: false,
  isCurrent: true,
  peakDate: null,
  peakDay: null,
  peakSource: null,
  postPeakLength: null,
  days: [day('2026-12-01', 1), day('2026-12-02', 2)],
};

describe('instructor notes on each day of the chart', () => {
  it('shows a box per day, with the saved notes, and saves what the instructor writes', async () => {
    const { calls } = mockApi({
      ...sessionFor(testUser({ id: 'a1', role: 'ADMIN', adminId: null })),
      'GET /admin/users/u1': () => ({ body: { user: testUser(), instructor: null, linkedAccount: null } }),
      'GET /admin/users/u1/consent': () => ({ body: { required: false, instructor: null, current: null, history: [] } }),
      'GET /admin/users/u1/cycles': () => ({ body: { cycles: [cycle], stats: {} } }),
      'GET /admin/users/u1/notes': () => ({ body: { notes: [{ date: '2026-12-01', body: 'Revisar sensación', updatedAt: '', author: null }] } }),
      'PUT /admin/users/u1/notes/2026-12-02': (body) => ({ body: { note: { date: '2026-12-02', body: (body as { body: string }).body, updatedAt: '', author: null } } }),
      'GET /admin/users/u1/chat': () => ({ body: { messages: [] } }),
      'GET /admin/users': () => ({ body: { users: [] } }),
    });
    renderRoute(<AdminUserPage />, { path: '/admin/users/:id', route: '/admin/users/u1' });

    expect(await screen.findByLabelText(/Your note for Tuesday, December 1st, 2026/)).toHaveValue('Revisar sensación');
    const second = screen.getByLabelText(/Your note for Wednesday, December 2nd, 2026/);
    await userEvent.type(second, 'Posible cúspide');
    await userEvent.tab();
    await waitFor(() => expect(calls.find((c) => c.method === 'PUT')?.body).toEqual({ body: 'Posible cúspide' }));
    expect(await screen.findByText('Saved')).toBeInTheDocument();
  });
});
