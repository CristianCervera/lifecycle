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

    // Nothing is preselected and the options are hidden
    await screen.findByLabelText('What did you feel during the day?');
    expect(screen.queryByRole('radiogroup', { name: 'Sensation' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('img', { name: 'No record' })[0]).toBeInTheDocument();

    // Choosing from the list is still possible
    await userEvent.click(screen.getAllByRole('button', { name: 'Choose from the list' })[0]!);
    await userEvent.click(screen.getByRole('radio', { name: /Slippery/ }));
    expect(screen.queryByRole('radiogroup', { name: 'Sensation' })).not.toBeInTheDocument();
    expect(screen.getAllByTestId('selected-option')[0]).toHaveTextContent('Slippery');
    await userEvent.click(screen.getByRole('button', { name: 'Choose from the list' }));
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
      sensationText: null,
      mucusText: null,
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
    await userEvent.type(await screen.findByLabelText('What did you feel during the day?'), 'seca');
    await userEvent.click(screen.getByRole('button', { name: 'Previous day' }));
    expect(confirm).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /March 10th, 2026 · Choose a day/ })).toBeInTheDocument();
  });

  it('suggests the options from what she writes and keeps a manual choice', async () => {
    const { calls } = mockApi({
      ...sessionFor(testUser()),
      'GET /observations': () => ({ body: { observations: [] } }),
      'GET /cycles': () => ({ body: { cycles: [], stats: {} } }),
      'PUT /observations/2026-03-12': (body) => ({ body: { observation: { id: 'o', date: '2026-03-12', ...(body as object) } } }),
    });
    renderRoute(<DailyLogPage />, { path: '/log/:date', route: '/log/2026-03-12' });

    await userEvent.type(await screen.findByLabelText('What did you feel during the day?'), 'muy resbaladiza');
    const [sensation] = screen.getAllByTestId('selected-option');
    expect(sensation).toHaveTextContent('Slippery');
    expect(sensation).toHaveTextContent('Suggested from what you wrote');

    await userEvent.type(screen.getByLabelText('What did you see?'), 'como clara de huevo');
    expect(screen.getAllByTestId('selected-option')[1]).toHaveTextContent('Clear & stretchy');

    // A manual choice is kept; the suggestion can be applied again with «Use it»
    await userEvent.click(screen.getAllByRole('button', { name: 'Change' })[0]!);
    await userEvent.click(screen.getByRole('radio', { name: /^Wet/ }));
    await userEvent.type(screen.getByLabelText('What did you feel during the day?'), ' y lubricada');
    expect(screen.getAllByTestId('selected-option')[0]).toHaveTextContent('WetChosen by you');
    await userEvent.click(screen.getByRole('button', { name: 'Use it' }));
    expect(screen.getAllByTestId('selected-option')[0]).toHaveTextContent('Slippery');

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(calls.some((c) => c.method === 'PUT')).toBe(true));
    expect(calls.find((c) => c.method === 'PUT')?.body).toMatchObject({
      sensation: 'SLIPPERY',
      sensationText: 'muy resbaladiza y lubricada',
      mucus: 'CLEAR_STRETCHY',
      mucusText: 'como clara de huevo',
      bleeding: 'NONE',
    });
  });

  it('only asks for bleeding when the period option is on', async () => {
    mockApi({
      ...sessionFor(testUser()),
      'GET /observations': () => ({ body: { observations: [] } }),
      'GET /cycles': () => ({ body: { cycles: [], stats: {} } }),
    });
    renderRoute(<DailyLogPage />, { path: '/log/:date', route: '/log/2026-03-13' });
    const toggle = await screen.findByRole('switch', { name: /I have my period or bleeding/ });
    expect(screen.queryByRole('radio', { name: /Heavy/ })).not.toBeInTheDocument();
    await userEvent.click(toggle);
    expect(screen.getByRole('radio', { name: /Moderate/ })).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(screen.getByRole('radio', { name: /Spotting/ }));
    expect(screen.getByRole('radio', { name: /Spotting/ })).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(toggle);
    expect(screen.queryByRole('radio', { name: /Spotting/ })).not.toBeInTheDocument();
  });

  it('requires the sensation and saves an empty appearance as «nothing»', async () => {
    const { calls } = mockApi({
      ...sessionFor(testUser()),
      'GET /observations': () => ({ body: { observations: [] } }),
      'GET /cycles': () => ({ body: { cycles: [], stats: {} } }),
      'PUT /observations/2026-03-14': (body) => ({ body: { observation: { id: 'o', date: '2026-03-14', ...(body as object) } } }),
    });
    renderRoute(<DailyLogPage />, { path: '/log/:date', route: '/log/2026-03-14' });
    await userEvent.click(await screen.findByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Describe or choose the sensation to save the day.');
    expect(calls.some((c) => c.method === 'PUT')).toBe(false);

    await userEvent.type(screen.getByLabelText('What did you feel during the day?'), 'seca');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(calls.some((c) => c.method === 'PUT')).toBe(true));
    expect(calls.find((c) => c.method === 'PUT')?.body).toMatchObject({ sensation: 'DRY', sensationText: 'seca', mucus: 'NONE', mucusText: null });
  });

  it('offers the new appearance options', async () => {
    mockApi({
      ...sessionFor(testUser()),
      'GET /observations': () => ({ body: { observations: [] } }),
      'GET /cycles': () => ({ body: { cycles: [], stats: {} } }),
    });
    renderRoute(<DailyLogPage />, { path: '/log/:date', route: '/log/2026-03-14' });
    await userEvent.type(await screen.findByLabelText('What did you see?'), 'líquido, como agua');
    expect(screen.getAllByTestId('selected-option')[0]).toHaveTextContent('Watery');
    await userEvent.click(screen.getByRole('button', { name: 'Change' }));
    for (const name of ['Crumbly', 'Cloudy', 'Watery', 'Clear', 'Blood-tinged']) {
      // option name = title + description: match the title followed by a capitalised description
      expect(screen.getByRole('radio', { name: new RegExp(`^${name} [A-Z]`) })).toBeInTheDocument();
    }
    expect(screen.getAllByRole('radio')).toHaveLength(10);
  });
});
