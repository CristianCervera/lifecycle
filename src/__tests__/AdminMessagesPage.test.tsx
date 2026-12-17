import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AdminMessagesPage } from '../pages/admin/AdminMessagesPage';
import { mockApi, renderRoute, sessionFor, testUser } from '../test/utils';

const admin = testUser({ id: 'a1', role: 'ADMIN', firstName: 'Ana', email: 'ana@test.dev' });
const person = (id: string, firstName: string, lastName: string) => ({ id, firstName, lastName, avatarPath: null, status: 'ACTIVE' as const });
const conversations = [
  {
    id: 'u1',
    userId: 'u1',
    people: [person('u1', 'Lucía', 'Martín'), person('u2', 'Luis', 'Gil')],
    unread: 2,
    lastMessage: { body: 'Hoy he notado algo distinto', createdAt: new Date().toISOString(), mine: false, fromUser: 'Luis' },
  },
  { id: 'u3', userId: 'u3', people: [person('u3', 'Bea', 'Sanz')], unread: 0, lastMessage: null },
];

describe('<AdminMessagesPage />', () => {
  it('lists every conversation and opens one to read and reply', async () => {
    const { calls } = mockApi({
      ...sessionFor(admin),
      'GET /admin/chat/conversations': () => ({ body: { conversations } }),
      'GET /admin/users/u1/chat': () => ({
        body: { messages: [{ id: 'm1', body: 'Hoy he notado algo distinto', date: null, createdAt: new Date().toISOString(), readAt: null, mine: false, sender: { id: 'u2', firstName: 'Luis', lastName: 'Gil', role: 'USER' } }] },
      }),
      'POST /admin/users/u1/chat/read': () => ({ status: 204 }),
      'POST /admin/users/u1/chat': () => ({ status: 201, body: {} }),
    });
    renderRoute(<AdminMessagesPage />, { path: '/admin/messages/:id?', route: '/admin/messages' });

    const list = await screen.findByRole('list', { name: 'Conversations' });
    const rows = within(list).getAllByRole('link');
    expect(rows[0]).toHaveTextContent('Lucía Martín with Luis');
    expect(rows[0]).toHaveTextContent('Luis: Hoy he notado algo distinto');
    expect(within(rows[0]!).getByLabelText('2 unread messages')).toBeInTheDocument();
    expect(rows[1]).toHaveTextContent('No messages yet');
    expect(screen.getByText('Pick a conversation to read it and reply.')).toBeInTheDocument();

    await userEvent.type(screen.getByPlaceholderText('Search conversation'), 'bea');
    expect(within(list).getAllByRole('link')).toHaveLength(1);
    await userEvent.clear(screen.getByPlaceholderText('Search conversation'));

    await userEvent.click(within(list).getAllByRole('link')[0]!);
    expect(await screen.findByRole('heading', { name: 'Lucía Martín with Luis' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /View profile/ })).toHaveAttribute('href', '/admin/users/u1');
    await waitFor(() => expect(calls.some((c) => c.method === 'POST' && c.path === '/admin/users/u1/chat/read')).toBe(true));

    await userEvent.type(screen.getByPlaceholderText('Write to Lucía…'), 'Cuéntame más');
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(calls.find((c) => c.method === 'POST' && c.path === '/admin/users/u1/chat')?.body).toEqual({ body: 'Cuéntame más' }));
  });
});
