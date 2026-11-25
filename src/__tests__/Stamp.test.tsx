import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Stamp, StampLegend } from '../components/chart/Stamp';
import { SymbolPicker } from '../components/SymbolPicker';
import i18n from '../i18n';

describe('<Stamp />', () => {
  it('draws the official symbols with their names', () => {
    render(
      <>
        <Stamp stamp="NONE" symbol="PEAK" />
        <Stamp stamp="NONE" symbol="PEAK_DISCHARGE_2" />
        <Stamp stamp="NONE" symbol="DRY_3" />
        <Stamp stamp="NONE" symbol="FERTILE_SPOTTING" />
      </>,
    );
    expect(screen.getByRole('img', { name: 'Peak' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Peak day 2 with discharge' })).toHaveTextContent('2');
    expect(screen.getByRole('img', { name: 'Dry day 3' })).toHaveTextContent('3');
    expect(screen.getByRole('img', { name: 'Fertile with spotting' })).toBeInTheDocument();
  });

  it('keeps an accessible label for days without symbol', () => {
    render(<Stamp stamp="WHITE" isPeak />);
    expect(screen.getByRole('img', { name: 'Mucus · Peak' })).toBeInTheDocument();
  });

  it('renders the legend with the official Spanish names', async () => {
    await i18n.changeLanguage('es');
    render(<StampLegend detailed />);
    for (const name of ['Sangrado', 'Goteo', 'Sequedad', 'Flujo', 'Fertilidad', 'Cúspide', 'Fertilidad con goteo', 'Cúspide día 1 con sequedad', 'Flujo día 2']) {
      expect(screen.getByText(name)).toBeInTheDocument();
    }
  });
});

describe('<SymbolPicker />', () => {
  it('shows the suggested stamp and lets the woman choose another one', async () => {
    const onChange = vi.fn();
    render(<SymbolPicker value={null} suggested="DRY_1" onChange={onChange} />);
    expect(screen.getByText('Dry day 1')).toBeInTheDocument();
    expect(screen.getByText('Suggested by the rules')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Choose another stamp' }));
    const dialog = await screen.findByRole('dialog', { name: 'Choose the stamp' });
    expect(within(dialog).getAllByRole('radio')).toHaveLength(19);
    await userEvent.click(within(dialog).getByRole('radio', { name: /Peak day 3 with discharge/ }));
    expect(onChange).toHaveBeenCalledWith('PEAK_DISCHARGE_3');
  });

  it('choosing the suggested stamp again means «automatic»', async () => {
    const onChange = vi.fn();
    render(<SymbolPicker value="DISCHARGE" suggested="DRY" onChange={onChange} />);
    expect(screen.getByText('Chosen by you')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Use the suggested one' }));
    expect(onChange).toHaveBeenCalledWith(null);
  });
});
