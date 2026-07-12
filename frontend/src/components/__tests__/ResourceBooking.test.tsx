import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

import ResourceBooking from '../ResourceBooking';
import { setToken } from '../../utils/auth';

function renderBooking(onBookingSuccess = vi.fn()): { inputs: HTMLInputElement[]; onBookingSuccess: ReturnType<typeof vi.fn> } {
  setToken('dummy.jwt.token');
  const { container } = render(<ResourceBooking resourceId={1} onBookingSuccess={onBookingSuccess} />);
  const inputs = Array.from(container.querySelectorAll('input[type="datetime-local"]')) as HTMLInputElement[];
  return { inputs, onBookingSuccess };
}

describe('ResourceBooking', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('shows the error banner when the server returns a 409 conflict', async () => {
    const onBookingSuccess = vi.fn();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 409,
      json: async () => ({ error: 'This slot overlaps an existing booking.' }),
    }));

    const { inputs } = renderBooking(onBookingSuccess);
    const [start, end] = inputs;
    fireEvent.change(start, { target: { value: '2026-07-12T10:00' } });
    fireEvent.change(end, { target: { value: '2026-07-12T11:00' } });
    fireEvent.click(screen.getByRole('button', { name: /book resource/i }));

    await waitFor(() => expect(screen.getByText(/this slot overlaps an existing booking/i)).toBeInTheDocument());
    expect(onBookingSuccess).not.toHaveBeenCalled();
  });

  it('resets fields and calls onBookingSuccess on a successful booking', async () => {
    const onBookingSuccess = vi.fn();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ booking: { id: 1, resource_id: 1 } }),
    }));

    const { inputs } = renderBooking(onBookingSuccess);
    const [start, end] = inputs;
    fireEvent.change(start, { target: { value: '2026-07-12T10:00' } });
    fireEvent.change(end, { target: { value: '2026-07-12T11:00' } });
    fireEvent.click(screen.getByRole('button', { name: /book resource/i }));

    await waitFor(() => expect(onBookingSuccess).toHaveBeenCalledTimes(1));
    expect(start.value).toBe('');
    expect(end.value).toBe('');
  });

  it('blocks the request client-side when start is not before end', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const { inputs } = renderBooking();
    const [start, end] = inputs;
    fireEvent.change(start, { target: { value: '2026-07-12T11:00' } });
    fireEvent.change(end, { target: { value: '2026-07-12T10:00' } });
    fireEvent.click(screen.getByRole('button', { name: /book resource/i }));

    await waitFor(() => expect(screen.getByText(/start time must be before end time/i)).toBeInTheDocument());
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
