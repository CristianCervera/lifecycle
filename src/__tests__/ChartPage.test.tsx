import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { buildCycles, DRY_BIP, type ObservationInput } from '../lib/billings-engine';
import { ChartPage } from '../pages/user/ChartPage';
import { mockApi, renderRoute, sessionFor, testUser } from '../test/utils';
import { toObservations } from './fixtures/billings-scenarios';

function chart() {
  // Past cycle with a Peak, then the current cycle
  const { observations } = toObservations('R R D M P M D D D D D R D M');
  const obs = (observations as ObservationInput[]).map((o) =>
    o.date === '2026-01-14' ? { ...o, sensationText: 'un poco húmeda', mucusText: 'pegajoso, se rompe', notes: 'Viaje a Madrid' } : o,
  );
  return { cycles: buildCycles(obs, '2026-01-14', DRY_BIP).reverse(), stats: { completedCycles: 1 }, bip: DRY_BIP };
}

describe('<ChartPage />', () => {
  it('shows the current cycle large with stamp, sensation and appearance for each day', async () => {
    mockApi({ ...sessionFor(testUser()), 'GET /cycles': () => ({ body: chart() }), 'GET /couple': () => ({ body: { couple: null, incoming: [] } }) });
    renderRoute(<ChartPage />);
    const detail = await screen.findByRole('list', { name: 'Cycle chart day by day' });
    const days = within(detail).getAllByRole('button');
    expect(days).toHaveLength(3); // Jan 12-14
    const last = days.at(-1)!;
    expect(last).toHaveAccessibleName(/Wednesday, January 14th, 2026 · Day 3 · Fertile · Sensation: un poco húmeda · Appearance: pegajoso, se rompe · Notes: Viaje a Madrid/);
    expect(within(last).getByText('Viaje a Madrid')).toBeInTheDocument();
    expect(within(last).getByText('un poco húmeda')).toBeInTheDocument();
    expect(within(last).getByText('pegajoso, se rompe')).toBeInTheDocument();
    // Days saved without text show the option name
    expect(within(days[1]!).getByText('Dry')).toBeInTheDocument();
    expect(within(days[1]!).getByText('Nothing')).toBeInTheDocument();
  });

  it('past cycles are compact and can be expanded', async () => {
    mockApi({ ...sessionFor(testUser()), 'GET /cycles': () => ({ body: chart() }), 'GET /couple': () => ({ body: { couple: null, incoming: [] } }) });
    renderRoute(<ChartPage />);
    await screen.findByRole('list', { name: 'Cycle chart day by day' });
    expect(screen.getAllByRole('list', { name: 'Cycle chart day by day' })).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'See details' }));
    expect(screen.getAllByRole('list', { name: 'Cycle chart day by day' })).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Compact view' })).toBeInTheDocument();
  });
});
