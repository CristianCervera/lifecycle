import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AccountMenu } from '../components/layout/AccountMenu';
import { mockApi, renderRoute, sessionFor, testUser } from '../test/utils';

describe('<AccountMenu />', () => {
  it('opens from the avatar with profile and sign out, and closes with Escape or a click outside', async () => {
    mockApi(sessionFor(testUser()));
    renderRoute(
      <>
        <AccountMenu />
        <p>outside</p>
      </>,
    );
    const button = await screen.findByRole('button', { name: 'Account menu for Lucía Martín' });
    expect(button).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(button);
    const menu = screen.getByRole('menu', { name: 'Account' });
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(within(menu).getAllByRole('menuitem').map((i) => i.textContent)).toEqual(['Profile', 'Settings', 'Log out']);
    expect(within(menu).getByRole('menuitem', { name: 'Profile' })).toHaveFocus();

    // Arrow keys move between options, Escape closes and returns focus
    await userEvent.keyboard('{ArrowDown}');
    expect(within(menu).getByRole('menuitem', { name: 'Settings' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
    expect(button).toHaveFocus();

    await userEvent.click(button);
    await userEvent.click(screen.getByText('outside'));
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
  });

  it('«Profile» goes to the profile and «Log out» ends the session', async () => {
    const { calls } = mockApi({ ...sessionFor(testUser()), 'POST /auth/logout': () => ({ status: 204 }) });
    renderRoute(<AccountMenu />, { path: '/today', route: '/today' });
    await userEvent.click(await screen.findByRole('button', { name: /Account menu/ }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Profile' }));
    expect(await screen.findByTestId('redirected')).toBeInTheDocument(); // navigated to /settings

    const again = renderRoute(<AccountMenu />);
    await userEvent.click(await within(again.container).findByRole('button', { name: /Account menu/ }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Log out' }));
    await waitFor(() => expect(calls.some((c) => c.method === 'POST' && c.path === '/auth/logout')).toBe(true));
  });
});
