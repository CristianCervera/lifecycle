import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MonthCalendar } from '../components/chart/MonthCalendar';

const marks = new Map([
  ['2026-03-02', { stamp: 'RED' as const, isPeak: false, peakCount: null }],
  ['2026-03-14', { stamp: 'WHITE' as const, isPeak: true, peakCount: null }],
]);

describe('<MonthCalendar />', () => {
  it('shows the month with recorded days and disables future days', () => {
    render(<MonthCalendar value="2026-03-10" max="2026-03-20" marks={marks} onSelect={() => {}} />);
    expect(screen.getByRole('button', { name: 'March 2026' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Monday, March 2nd, 2026 · Bleeding/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /March 14th, 2026 · Mucus · Peak/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /March 5th, 2026 · not recorded/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /March 21st, 2026/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: /March 10th, 2026/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /March 20th, 2026/ })).toHaveAttribute('aria-current', 'date');
    expect(screen.getByRole('button', { name: 'Next month' })).toBeDisabled();
  });

  it('navigates months and selects a day', async () => {
    const onSelect = vi.fn();
    render(<MonthCalendar value="2026-03-10" max="2026-03-20" onSelect={onSelect} />);
    await userEvent.click(screen.getByRole('button', { name: 'Previous month' }));
    await userEvent.click(screen.getByRole('button', { name: 'Previous month' }));
    expect(screen.getByRole('button', { name: 'January 2026' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /January 15th, 2026/ }));
    expect(onSelect).toHaveBeenCalledWith('2026-01-15');
  });

  it('jumps far back with the month/year picker', async () => {
    const onSelect = vi.fn();
    render(<MonthCalendar value="2026-03-10" max="2026-03-20" onSelect={onSelect} />);
    await userEvent.click(screen.getByRole('button', { name: 'March 2026' }));
    await userEvent.click(screen.getByRole('button', { name: 'Previous year' }));
    expect(screen.getByText('2025')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /^june$/i }));
    await userEvent.click(screen.getByRole('button', { name: /June 3rd, 2025/ }));
    expect(onSelect).toHaveBeenCalledWith('2025-06-03');
  });

  it('moves the focus with the arrow keys', async () => {
    render(<MonthCalendar value="2026-03-10" max="2026-03-20" onSelect={() => {}} />);
    const grid = screen.getByRole('grid');
    within(grid).getByRole('button', { name: /March 10th, 2026/ }).focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(document.activeElement).toHaveAccessibleName(/March 17th, 2026/);
    await userEvent.keyboard('{ArrowLeft}');
    expect(document.activeElement).toHaveAccessibleName(/March 16th, 2026/);
  });
});
