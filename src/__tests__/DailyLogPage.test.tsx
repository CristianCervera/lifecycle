import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DailyLogPage } from '../pages/user/DailyLogPage';
import { mockApi, renderRoute, sessionFor, testUser } from '../test/utils';

const emptyDay = (date: string) => ({
  ...sessionFor(testUser()),
  'GET /observations': () => ({ body: { observations: [] } }),
  'GET /cycles': () => ({ body: { cycles: [], stats: {} } }),
  [`PUT /observations/${date}`]: (body: unknown) => ({ body: { observation: { id: 'o', date, ...(body as object) } } }),
});
const putBody = (calls: { method: string; body: unknown }[]) => calls.find((c) => c.method === 'PUT')?.body;

describe('<DailyLogPage />', () => {
  it('only asks for text and interprets it behind the scenes', async () => {
    const { calls } = mockApi(emptyDay('2026-03-10'));
    renderRoute(<DailyLogPage />, { path: '/log/:date', route: '/log/2026-03-10' });

    const sensation = await screen.findByLabelText('What did you feel during the day?');
    // No options for sensation or appearance
    expect(screen.queryByRole('radiogroup', { name: 'Sensation' })).not.toBeInTheDocument();
    expect(screen.queryByRole('radiogroup', { name: 'Appearance' })).not.toBeInTheDocument();
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    expect(screen.getAllByRole('img', { name: 'No record' })[0]).toBeInTheDocument();

    await userEvent.type(sensation, 'muy resbaladiza');
    await userEvent.type(screen.getByLabelText('What did you see?'), 'transparente y elástico');
    // The live stamp preview reflects the interpretation
    expect(screen.getAllByRole('img', { name: 'Fertile' })[0]).toBeInTheDocument();
    await userEvent.click(screen.getByRole('switch', { name: /Intercourse/ }));

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(calls.some((c) => c.method === 'PUT')).toBe(true));
    expect(putBody(calls)).toEqual({
      bleeding: 'NONE',
      sensation: 'SLIPPERY',
      mucus: 'CLEAR_STRETCHY',
      peak: false,
      intercourse: true,
      notes: null,
      sensationText: 'muy resbaladiza',
      mucusText: 'transparente y elástico',
      symbol: null,
      startsCycle: false,
    });
    expect(await screen.findByText('Observation saved')).toBeInTheDocument();
  });

  it('loads an existing observation', async () => {
    mockApi({
      ...sessionFor(testUser()),
      'GET /observations': () => ({
        body: {
          observations: [
            { id: 'o1', date: '2026-03-09', bleeding: 'HEAVY', sensation: 'WET', mucus: 'NONE', peak: false, intercourse: false, notes: 'cramps', sensationText: 'mojada', mucusText: '' },
          ],
        },
      }),
    });
    renderRoute(<DailyLogPage />, { path: '/log/:date', route: '/log/2026-03-09' });
    expect(await screen.findByDisplayValue('cramps')).toBeInTheDocument();
    expect(screen.getByDisplayValue('mojada')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Heavy/ })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('button', { name: 'Delete entry' })).toBeInTheDocument();
  });

  it('opens the calendar from the date and jumps to another day', async () => {
    mockApi(emptyDay('2026-03-10'));
    renderRoute(<DailyLogPage />, { path: '/log/:date', route: '/log/2026-03-10' });
    await userEvent.click(await screen.findByRole('button', { name: /Tuesday, March 10th, 2026 · Choose a day/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Choose a day' });
    await userEvent.click(within(dialog).getByRole('button', { name: /March 3rd, 2026/ }));
    expect(await screen.findByRole('button', { name: /Tuesday, March 3rd, 2026 · Choose a day/ })).toBeInTheDocument();
  });

  it('asks before leaving a day with unsaved changes', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    mockApi(emptyDay('2026-03-10'));
    renderRoute(<DailyLogPage />, { path: '/log/:date', route: '/log/2026-03-10' });
    await userEvent.type(await screen.findByLabelText('What did you feel during the day?'), 'seca');
    await userEvent.click(screen.getByRole('button', { name: 'Previous day' }));
    expect(confirm).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /March 10th, 2026 · Choose a day/ })).toBeInTheDocument();
  });

  it('requires the sensation and saves an empty appearance as «nothing»', async () => {
    const { calls } = mockApi(emptyDay('2026-03-14'));
    renderRoute(<DailyLogPage />, { path: '/log/:date', route: '/log/2026-03-14' });
    await userEvent.click(await screen.findByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Describe the sensation to save the day.');
    expect(calls.some((c) => c.method === 'PUT')).toBe(false);

    await userEvent.type(screen.getByLabelText('What did you feel during the day?'), 'seca');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(calls.some((c) => c.method === 'PUT')).toBe(true));
    expect(putBody(calls)).toMatchObject({ sensation: 'DRY', sensationText: 'seca', mucus: 'NONE', mucusText: null });
  });

  it('when the text is not recognised, the chosen stamp is used', async () => {
    const { calls } = mockApi(emptyDay('2026-03-15'));
    renderRoute(<DailyLogPage />, { path: '/log/:date', route: '/log/2026-03-15' });
    await userEvent.type(await screen.findByLabelText('What did you feel during the day?'), 'normal, como siempre');
    expect(screen.getByText(/I do not recognise this description/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('I do not recognise the sensation');
    expect(calls.some((c) => c.method === 'PUT')).toBe(false);

    await userEvent.click(screen.getByRole('button', { name: 'Choose another stamp' }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('radio', { name: /^Discharge$/ }));
    expect(screen.getByText(/the stamp you chose will be used/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(calls.some((c) => c.method === 'PUT')).toBe(true));
    expect(putBody(calls)).toMatchObject({ sensation: 'MOIST', mucus: 'STICKY', symbol: 'DISCHARGE', sensationText: 'normal, como siempre' });
  });

  it('reads the new appearance types', async () => {
    const { calls } = mockApi(emptyDay('2026-03-16'));
    renderRoute(<DailyLogPage />, { path: '/log/:date', route: '/log/2026-03-16' });
    await userEvent.type(await screen.findByLabelText('What did you feel during the day?'), 'mojada');
    await userEvent.type(screen.getByLabelText('What did you see?'), 'líquido, como agua');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(calls.some((c) => c.method === 'PUT')).toBe(true));
    expect(putBody(calls)).toMatchObject({ sensation: 'WET', mucus: 'WATERY' });
  });

  it('only asks for bleeding when the period option is on', async () => {
    mockApi(emptyDay('2026-03-13'));
    renderRoute(<DailyLogPage />, { path: '/log/:date', route: '/log/2026-03-13' });
    const toggle = await screen.findByRole('switch', { name: /I have my period or bleeding/ });
    expect(screen.queryByRole('radio', { name: /Heavy/ })).not.toBeInTheDocument();
    await userEvent.click(toggle);
    expect(screen.getByRole('radio', { name: /Moderate/ })).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(toggle);
    expect(screen.queryByRole('radio', { name: /Moderate/ })).not.toBeInTheDocument();
  });

  it('bleeding without a previous Peak is not a period unless marked as one', async () => {
    const { buildCycles } = await import('../lib/billings-engine');
    const { toObservations } = await import('./fixtures/billings-scenarios');
    const { observations } = toObservations('R R D M D D D'); // Jan 1-7, no Peak
    const chart = { cycles: buildCycles(observations as never, '2026-01-08').reverse(), stats: {}, bip: { sensation: 'DRY', mucus: 'NONE' } };
    const { calls } = mockApi({
      ...sessionFor(testUser()),
      'GET /observations': () => ({ body: { observations: [] } }),
      'GET /cycles': () => ({ body: chart }),
      'PUT /observations/2026-01-08': (body: unknown) => ({ body: { observation: { id: 'o', date: '2026-01-08', ...(body as object) } } }),
    });
    renderRoute(<DailyLogPage />, { path: '/log/:date', route: '/log/2026-01-08' });
    await userEvent.click(await screen.findByRole('switch', { name: /I have my period or bleeding/ }));
    expect(await screen.findByTestId('rule-title')).toHaveTextContent('Rule 3 · Bleeding without a Peak');

    const startsCycle = screen.getByRole('switch', { name: /It is my period: start a new cycle/ });
    await userEvent.click(startsCycle);
    expect(screen.getByTestId('rule-title')).toHaveTextContent('Rule 1 · Menstruation');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(calls.some((c) => c.method === 'PUT')).toBe(true));
    expect(putBody(calls)).toMatchObject({ bleeding: 'MODERATE', startsCycle: true });
  });
});
