import { act, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SlowServerNotice } from '../components/SlowServerNotice';
import { api } from '../lib/api';

describe('<SlowServerNotice />', () => {
  it('appears only while a request takes more than 3 seconds', async () => {
    vi.useFakeTimers();
    let resolve!: (r: Response) => void;
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((r) => (resolve = r))));
    render(<SlowServerNotice />);
    const pending = api.get('/cycles');

    await act(() => vi.advanceTimersByTimeAsync(2900));
    expect(screen.queryByText(/Connecting to the server/)).not.toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(200));
    expect(screen.getByText(/Connecting to the server/)).toBeInTheDocument();

    await act(async () => {
      resolve(new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } }));
      await pending;
    });
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(screen.queryByText(/Connecting to the server/)).not.toBeInTheDocument();
    vi.useRealTimers();
  });
});
