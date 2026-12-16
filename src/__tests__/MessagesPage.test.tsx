import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { MessagesPage } from '../pages/user/MessagesPage';
import { mockApi, renderRoute, sessionFor, testUser } from '../test/utils';

const instructor = { id: 'a1', firstName: 'Inés', lastName: 'Gil' };
const msg = (over: object) => ({ id: Math.random().toString(), body: '', date: null, createdAt: '2026-12-16T10:00:00.000Z', readAt: null, mine: false, sender: { ...instructor, role: 'ADMIN' }, ...over });

describe('<MessagesPage />', () => {
  it('shows the conversation, marks it as read and sends a message', async () => {
    const messages = [
      msg({ id: 'm1', body: '¿Cómo vas con el registro?', date: '2026-12-10' }),
      msg({ id: 'm2', body: 'Bien, gracias', mine: true, readAt: '2026-12-16T11:00:00.000Z', sender: { id: 'u1', firstName: 'Lucía', lastName: 'Martín', role: 'USER' } }),
    ];
    const { calls } = mockApi({
      ...sessionFor(testUser()),
      'GET /chat': () => ({ body: { instructor, messages } }),
      'POST /chat/read': () => ({ status: 204 }),
      'POST /chat': (body) => {
        messages.push(msg({ id: 'm3', body: (body as { body: string }).body, mine: true, sender: null }));
        return { status: 201, body: { message: {} } };
      },
    });
    renderRoute(<MessagesPage />, { path: '/messages', route: '/messages' });

    expect(await screen.findByRole('heading', { name: 'Inés Gil' })).toBeInTheDocument();
    const log = screen.getByRole('log', { name: 'Messages' });
    expect(within(log).getByText('¿Cómo vas con el registro?')).toBeInTheDocument();
    expect(within(log).getByRole('button', { name: /About 10 Dec/ })).toBeInTheDocument();
    expect(within(log).getByLabelText('Read')).toBeInTheDocument();
    await waitFor(() => expect(calls.some((c) => c.path === '/chat/read')).toBe(true));

    await userEvent.type(screen.getByLabelText('Write a message…'), 'Hoy he notado un cambio');
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(calls.find((c) => c.method === 'POST' && c.path === '/chat')?.body).toEqual({ body: 'Hoy he notado un cambio' }));
    expect(await within(log).findByText('Hoy he notado un cambio')).toBeInTheDocument();
    expect(screen.getByLabelText('Write a message…')).toHaveValue('');
  });

  it('opens the day a message refers to', async () => {
    mockApi({ ...sessionFor(testUser()), 'GET /chat': () => ({ body: { instructor, messages: [msg({ body: 'Mira este día', date: '2026-12-10', readAt: 'x' })] } }) });
    renderRoute(<MessagesPage />, { path: '/messages', route: '/messages' });
    await userEvent.click(await screen.findByRole('button', { name: /About 10 Dec/ }));
    expect(screen.getByTestId('redirected')).toBeInTheDocument();
  });

  it('explains when there is no instructor yet', async () => {
    mockApi({ ...sessionFor(testUser()), 'GET /chat': () => ({ body: { instructor: null, messages: [] } }) });
    renderRoute(<MessagesPage />, { path: '/messages', route: '/messages' });
    expect(await screen.findByText(/You do not have an instructor assigned yet/)).toBeInTheDocument();
    expect(screen.queryByLabelText('Write a message…')).not.toBeInTheDocument();
  });
});
