import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { SessionPage } from '../pages/admin/SessionPage';
import { mockApi, renderRoute, sessionFor, testUser } from '../test/utils';

const start = new Date(Date.now() - 10 * 60_000);
const appointment = (staffNotes: string | null) => ({
  id: 'ap1',
  startsAt: start.toISOString(),
  endsAt: new Date(start.getTime() + 3_600_000).toISOString(),
  durationMinutes: 60,
  timeZone: 'Europe/Madrid',
  location: null,
  meetingUrl: 'https://meet.google.com/abc-defg-hij',
  notes: null,
  staffNotes,
  status: 'SCHEDULED',
  user: { id: 'u1', members: [{ id: 'u1', firstName: 'Lucía', lastName: 'Martín' }] },
  instructor: { id: 'a1', firstName: 'Inés', lastName: 'Gil' },
});

describe('<SessionPage />', () => {
  it('the instructor writes the session notes next to the call and they save by themselves', async () => {
    let stored: string | null = 'Inicio';
    const { calls } = mockApi({
      ...sessionFor(testUser({ id: 'a1', role: 'ADMIN', adminId: null })),
      'GET /admin/appointments/ap1': () => ({ body: { appointment: appointment(stored) } }),
      'PUT /admin/appointments/ap1/notes': (body) => {
        stored = (body as { body: string }).body;
        return { body: { appointment: appointment(stored) } };
      },
    });
    renderRoute(<SessionPage />, { path: '/admin/appointments/:id', route: '/admin/appointments/ap1' });
    const pad = await screen.findByLabelText('Session notes');
    expect(pad).toHaveValue('Inicio');
    expect(screen.getByText(/Live/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Join the video call' })).toHaveAttribute('href', 'https://meet.google.com/abc-defg-hij');

    await userEvent.type(pad, ' · dudas con el flujo');
    await waitFor(() => expect(stored).toBe('Inicio · dudas con el flujo'), { timeout: 3000 });
    expect(await screen.findByText(/Saved at/)).toBeInTheDocument();
    expect(calls.filter((c) => c.method === 'PUT').length).toBeGreaterThanOrEqual(1);
  });
});
