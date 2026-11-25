import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DailyLogPage } from '../pages/user/DailyLogPage';
import { mockApi, renderRoute, sessionFor, testUser } from '../test/utils';

describe('<DailyLogPage />', () => {
  it('records an observation with a live stamp preview', async () => {
    const { calls } = mockApi({
      ...sessionFor(testUser()),
      'GET /observations': () => ({ body: { observations: [] } }),
      'PUT /observations/2026-03-10': (body) => ({ body: { observation: { id: 'o1', date: '2026-03-10', ...(body as object) } } }),
      'GET /cycles': () => ({ body: { cycles: [], stats: {} } }),
    });
    renderRoute(<DailyLogPage />, { path: '/log/:date', route: '/log/2026-03-10' });

    const sensation = await screen.findByRole('radiogroup', { name: 'Sensation' });
    expect(screen.getAllByRole('img', { name: 'Dry' })[0]).toBeInTheDocument();

    await userEvent.click(screen.getByRole('radio', { name: /Slippery/ }));
    expect(sensation.querySelector('[aria-checked="true"]')).toHaveTextContent('Slippery');
    await userEvent.click(screen.getByRole('radio', { name: /Clear & stretchy/ }));
    await userEvent.click(screen.getByRole('switch', { name: /Intercourse/ }));
    expect(screen.getAllByRole('img', { name: 'Fertile' })[0]).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(calls.some((c) => c.method === 'PUT')).toBe(true));
    expect(calls.find((c) => c.method === 'PUT')?.body).toEqual({
      bleeding: 'NONE',
      sensation: 'SLIPPERY',
      mucus: 'CLEAR_STRETCHY',
      peak: false,
      intercourse: true,
      notes: null,
      symbol: null,
    });
    expect(await screen.findByText('Observation saved')).toBeInTheDocument();
  });

  it('loads an existing observation', async () => {
    mockApi({
      ...sessionFor(testUser()),
      'GET /observations': () => ({
        body: { observations: [{ id: 'o1', date: '2026-03-09', bleeding: 'HEAVY', sensation: 'WET', mucus: 'NONE', peak: false, intercourse: false, notes: 'cramps' }] },
      }),
    });
    renderRoute(<DailyLogPage />, { path: '/log/:date', route: '/log/2026-03-09' });
    expect(await screen.findByDisplayValue('cramps')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Heavy/ })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('button', { name: 'Delete entry' })).toBeInTheDocument();
  });

  it('opens the calendar from the date and jumps to another day', async () => {
    mockApi({
      ...sessionFor(testUser()),
      'GET /observations': () => ({ body: { observations: [] } }),
      'GET /cycles': () => ({ body: { cycles: [], stats: {} } }),
    });
    renderRoute(<DailyLogPage />, { path: '/log/:date', route: '/log/2026-03-10' });
    await userEvent.click(await screen.findByRole('button', { name: /Tuesday, March 10th, 2026 · Choose a day/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Choose a day' });
    await userEvent.click(within(dialog).getByRole('button', { name: /March 3rd, 2026/ }));
    expect(await screen.findByRole('button', { name: /Tuesday, March 3rd, 2026 · Choose a day/ })).toBeInTheDocument();
  });

  it('asks before leaving a day with unsaved changes', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    mockApi({
      ...sessionFor(testUser()),
      'GET /observations': () => ({ body: { observations: [] } }),
      'GET /cycles': () => ({ body: { cycles: [], stats: {} } }),
    });
    renderRoute(<DailyLogPage />, { path: '/log/:date', route: '/log/2026-03-10' });
    await userEvent.click(await screen.findByRole('radio', { name: /Slippery/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Previous day' }));
    expect(confirm).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /March 10th, 2026 · Choose a day/ })).toBeInTheDocument();
  });
});
