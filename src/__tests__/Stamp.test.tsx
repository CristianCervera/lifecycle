import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Stamp, StampLegend } from '../components/chart/Stamp';
import i18n from '../i18n';

describe('<Stamp />', () => {
  it('has an accessible label including the Peak', () => {
    render(<Stamp stamp="WHITE" isPeak />);
    expect(screen.getByRole('img', { name: 'Mucus · Peak' })).toHaveTextContent('P');
  });

  it('shows the count after the Peak', () => {
    render(<Stamp stamp="WHITE" peakCount={2} />);
    expect(screen.getByRole('img', { name: 'Mucus · P+2' })).toHaveTextContent('2');
  });

  it('renders the legend in Spanish', async () => {
    await i18n.changeLanguage('es');
    render(<StampLegend detailed />);
    expect(screen.getByText('Sangrado')).toBeInTheDocument();
    expect(screen.getByText('Seco')).toBeInTheDocument();
    expect(screen.getByText('Flujo infértil')).toBeInTheDocument();
  });
});
