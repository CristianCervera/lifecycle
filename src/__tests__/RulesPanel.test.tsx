import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { buildCycles, DRY_BIP, type ObservationInput } from '../lib/billings-engine';
import { DailyLogPage } from '../pages/user/DailyLogPage';
import { mockApi, renderRoute, sessionFor, testUser } from '../test/utils';
import { toObservations } from './fixtures/billings-scenarios';

/** Chart of Jan 1-4: heavy, heavy, dry (BIP), moist+sticky (change). Today: Jan 5. */
function chart() {
  const { observations } = toObservations('R R D M');
  return { cycles: buildCycles(observations as ObservationInput[], '2026-01-05', DRY_BIP).reverse(), stats: {}, bip: DRY_BIP };
}

describe('method rules while filling a day', () => {
  it('shows the rule that applies and updates it live (count 1 after a change)', async () => {
    mockApi({
      ...sessionFor(testUser()),
      'GET /cycles': () => ({ body: chart() }),
      'GET /observations': () => ({ body: { observations: [] } }),
    });
    renderRoute(<DailyLogPage />, { path: '/log/:date', route: '/log/2026-01-05' });

    // Nothing written yet → not recorded
    await waitFor(() => expect(screen.getByTestId('rule-title')).toHaveTextContent('No observation'));
    // Dry → the BIP returns after the change → Early Day Rule 4, count 1
    const sensation = screen.getByLabelText('What did you feel during the day?');
    await userEvent.type(sensation, 'seca');
    expect(screen.getByTestId('rule-title')).toHaveTextContent('Rule 4 · Count 1 of 3');
    expect(screen.getAllByRole('img', { name: 'Dry day 1' })[0]).toBeInTheDocument();

    // Mucus again → new point of change (rule 3)
    await userEvent.clear(sensation);
    await userEvent.type(sensation, 'húmeda');
    expect(screen.getByTestId('rule-title')).toHaveTextContent('Rule 3 · Point of change');

    // Slippery → most fertile sign
    await userEvent.clear(sensation);
    await userEvent.type(sensation, 'resbaladiza');
    expect(screen.getByTestId('rule-title')).toHaveTextContent('Most fertile sign');

    // All the rules are listed, with the current one highlighted
    await userEvent.click(screen.getByText('All the rules of the method'));
    expect(screen.getByText('Early Day Rule 4')).toBeInTheDocument();
    expect(screen.getByText('Peak Rule')).toBeInTheDocument();
    const current = document.querySelector('[aria-current="step"]');
    expect(current).toHaveTextContent('Early Day Rule 3');
  });

  it('applies the alternate-days rule on BIP days', async () => {
    const { observations } = toObservations('R R D D*');
    mockApi({
      ...sessionFor(testUser()),
      'GET /cycles': () => ({ body: { cycles: buildCycles(observations as ObservationInput[], '2026-01-05').reverse(), stats: {}, bip: DRY_BIP } }),
      'GET /observations': () => ({ body: { observations: [] } }),
    });
    renderRoute(<DailyLogPage />, { path: '/log/:date', route: '/log/2026-01-05' });
    await userEvent.type(await screen.findByLabelText('What did you feel during the day?'), 'seca');
    await waitFor(() => expect(screen.getByTestId('rule-title')).toHaveTextContent('Rule 2 · Alternate days'));
  });
});
