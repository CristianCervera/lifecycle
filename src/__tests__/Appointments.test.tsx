import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AppointmentDialog } from '../components/appointments/AppointmentDialog';
import { NextAppointmentCard } from '../components/appointments/NextAppointmentCard';
import { ClaimUserDialog } from '../pages/admin/ClaimUserDialog';
import { mockApi, renderRoute, sessionFor, testUser } from '../test/utils';

const inDays = (days: number, h = 18) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(h, 0, 0, 0);
  return d;
};
const appt = (start: Date, over = {}) => ({
  id: 'ap1',
  startsAt: start.toISOString(),
  endsAt: new Date(start.getTime() + 3_600_000).toISOString(),
  durationMinutes: 60,
  timeZone: 'Europe/Madrid',
  location: 'Online',
  notes: 'Trae tu gráfica',
  status: 'SCHEDULED',
  user: { id: 'u1', members: [{ id: 'u1', firstName: 'Lucía', lastName: 'Martín' }] },
  instructor: { id: 'a1', firstName: 'Inés', lastName: 'Gil' },
  ...over,
});

describe('appointments', () => {
  it('the home shows the next appointment', async () => {
    mockApi({ ...sessionFor(testUser()), 'GET /appointments': () => ({ body: { appointments: [appt(inDays(1)), appt(inDays(9), { id: 'ap2' })] } }) });
    renderRoute(<NextAppointmentCard />);
    expect(await screen.findByText('Next appointment')).toBeInTheDocument();
    expect(screen.getByText(/Tomorrow · 18:00/)).toBeInTheDocument();
    expect(screen.getByText('With Inés Gil')).toBeInTheDocument();
    expect(screen.getByText('Online')).toBeInTheDocument();
    expect(screen.getByText('Trae tu gráfica')).toBeInTheDocument();
    expect(screen.getByText('and 1 more appointment')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add to my calendar' })).toBeInTheDocument();
  });

  it('shows the video call link, highlighted when the appointment is on', async () => {
    const now = new Date();
    mockApi({
      ...sessionFor(testUser()),
      'GET /appointments': () => ({ body: { appointments: [appt(new Date(now.getTime() - 10 * 60_000), { meetingUrl: 'https://meet.google.com/abc-defg-hij' })] } }),
    });
    renderRoute(<NextAppointmentCard />);
    const join = await screen.findByRole('link', { name: 'Join the video call' });
    expect(join).toHaveAttribute('href', 'https://meet.google.com/abc-defg-hij');
    expect(join).toHaveAttribute('target', '_blank');
  });

  it('a later appointment shows the link without urgency', async () => {
    mockApi({ ...sessionFor(testUser()), 'GET /appointments': () => ({ body: { appointments: [appt(inDays(3), { meetingUrl: 'https://meet.google.com/x' })] } }) });
    renderRoute(<NextAppointmentCard />);
    expect(await screen.findByRole('link', { name: 'Video call link' })).toBeInTheDocument();
  });

  it('nothing is shown without appointments', async () => {
    const { calls } = mockApi({ ...sessionFor(testUser()), 'GET /appointments': () => ({ body: { appointments: [] } }) });
    const { container } = renderRoute(<NextAppointmentCard />);
    await waitFor(() => expect(calls.some((c) => c.path === '/appointments')).toBe(true));
    expect(container.textContent).toBe('');
  });

  it('the instructor picks a day (seeing busy hours) and schedules it', async () => {
    const busy = inDays(0, 21);
    const { calls } = mockApi({
      ...sessionFor(testUser({ id: 'a1', role: 'ADMIN', adminId: null })),
      'GET /admin/appointments': () => ({ body: { appointments: [appt(busy, { id: 'other', user: { id: 'u2', members: [{ id: 'u2', firstName: 'Eva', lastName: 'Sol' }] } })] } }),
      'POST /admin/users/u1/appointments': () => ({ status: 201, body: { appointment: appt(inDays(0)) } }),
    });
    renderRoute(<AppointmentDialog open onClose={() => {}} userId="u1" userName="Lucía" />);
    expect(await screen.findByText(/21:00–22:00 · Eva Sol/)).toBeInTheDocument();
    const time = screen.getByLabelText('Time');
    await userEvent.clear(time);
    await userEvent.type(time, '19:30');
    await userEvent.type(screen.getByLabelText('Place'), 'Consulta');
    expect(screen.getByRole('link', { name: /Create a Google Meet meeting/ })).toHaveAttribute('href', 'https://meet.google.com/new');
    const link = screen.getByLabelText('Video call link');
    await userEvent.type(link, 'meet.google.com/abc');
    await userEvent.click(screen.getByRole('button', { name: 'Schedule' }));
    expect(await screen.findByText('Paste a full link starting with https://')).toBeInTheDocument();
    await userEvent.clear(link);
    await userEvent.type(link, 'https://meet.google.com/abc-defg-hij');
    await userEvent.click(screen.getByRole('button', { name: 'Schedule' }));
    await waitFor(() => expect(calls.find((c) => c.path === '/admin/users/u1/appointments')).toBeTruthy());
    const body = calls.find((c) => c.path === '/admin/users/u1/appointments')!.body as { startsAt: string; durationMinutes: number; location: string; timeZone: string };
    const start = new Date(body.startsAt);
    expect([start.getHours(), start.getMinutes()]).toEqual([19, 30]);
    expect(body).toMatchObject({ durationMinutes: 60, location: 'Consulta', meetingUrl: 'https://meet.google.com/abc-defg-hij' });
    expect(body.timeZone).toBeTruthy();
  });

  it('the instructor adds a registered account to the tutoring', async () => {
    const { calls } = mockApi({
      ...sessionFor(testUser({ id: 'a1', role: 'ADMIN', adminId: null })),
      'POST /admin/users/claim': (body) =>
        (body as { email: string }).email === 'nuria@test.dev'
          ? { body: { user: testUser({ id: 'u9', firstName: 'Nuria' }) } }
          : { status: 404, body: { error: { code: 'USER_NOT_AVAILABLE' } } },
    });
    renderRoute(<ClaimUserDialog open onClose={() => {}} />);
    await userEvent.type(await screen.findByLabelText('Email'), 'otra@test.dev');
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('no account without instructor');
    const email = screen.getByLabelText('Email');
    await userEvent.clear(email);
    await userEvent.type(email, 'nuria@test.dev');
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(await screen.findByTestId('redirected')).toBeInTheDocument();
    expect(calls.filter((c) => c.path === '/admin/users/claim')).toHaveLength(2);
  });
});
