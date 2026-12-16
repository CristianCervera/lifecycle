import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildCycles, DRY_BIP, type ObservationInput } from '../lib/billings-engine';
import { monthsBetween, shiftMonth } from '../components/chart/ExportChartButton';
import { ChartPage } from '../pages/user/ChartPage';
import { mockApi, renderRoute, sessionFor, testUser } from '../test/utils';
import { toObservations } from './fixtures/billings-scenarios';

const now = new Date();
const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

function setup() {
  const { observations } = toObservations('R R D M P M D D D D D R D M');
  const cycles = buildCycles(observations as ObservationInput[], '2026-01-14', DRY_BIP).reverse();
  const api = mockApi({
    ...sessionFor(testUser()),
    'GET /cycles': () => ({ body: { cycles, stats: { completedCycles: 1 }, bip: DRY_BIP } }),
    'GET /couple': () => ({ body: { couple: null, incoming: [] } }),
    'GET /cycles/pdf': () => ({ body: {} }),
  });
  const create = vi.fn(() => 'blob:chart');
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: create, revokeObjectURL: vi.fn() }));
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  return { api, cycles, click };
}

afterEach(() => vi.restoreAllMocks());

describe('chart PDF export', () => {
  it('month helpers', () => {
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
    expect(shiftMonth('2026-11', 2)).toBe('2027-01');
    expect(monthsBetween('2025-11', '2026-02')).toBe(4);
  });

  it('downloads the current cycle by default and validates custom ranges', async () => {
    const { api, cycles, click } = setup();
    renderRoute(<ChartPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Export PDF' }));
    expect(screen.getByRole('radio', { name: 'Current cycle' })).toHaveAttribute('aria-checked', 'true');

    const start = cycles.find((c) => c.isCurrent)!.startDate.slice(0, 7);
    await userEvent.click(screen.getByRole('button', { name: 'Download PDF' }));
    const call = () => api.calls.filter((c) => c.path === '/cycles/pdf');
    await vi.waitFor(() => expect(call()).toHaveLength(1));
    expect(api.fetchMock.mock.calls.map(([u]) => String(u)).find((u) => u.includes('/cycles/pdf'))).toContain(`from=${start}&to=${thisMonth}`);
    await vi.waitFor(() => expect(click).toHaveBeenCalled());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Last 6 months, then an invalid custom range
    await userEvent.click(screen.getByRole('button', { name: 'Export PDF' }));
    await userEvent.click(screen.getByRole('radio', { name: 'Last 6 months' }));
    expect(screen.getByText('6 pages (one per month)')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: 'Custom' }));
    const from = screen.getByLabelText('From');
    await userEvent.clear(from);
    await userEvent.type(from, shiftMonth(thisMonth, 3));
    expect(screen.getByText('The start month must be before or equal to the end month.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Download PDF' })).toBeDisabled();
    await userEvent.clear(from);
    await userEvent.type(from, shiftMonth(thisMonth, -30));
    expect(screen.getByText('You can export at most 24 months at once.')).toBeInTheDocument();
  });
});
