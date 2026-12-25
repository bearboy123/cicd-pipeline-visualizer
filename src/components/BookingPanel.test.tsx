import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as apiClient from '@/lib/api-client';
import { BookingPanel } from './BookingPanel';

const conflictMessage = 'The requested time overlaps an existing booking.';

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_USE_MOCKS', 'true');
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe('BookingPanel', () => {
  it('loads and displays bookings for the selected resource', async () => {
    render(<BookingPanel />);

    expect(await screen.findByText('vehicle-1')).toBeInTheDocument();
    expect(screen.getByText(/operator-a/)).toBeInTheDocument();
  });

  it('shows the server conflict message when a booking cannot be reserved', async () => {
    vi.spyOn(apiClient, 'getBookings').mockResolvedValue([]);
    vi.spyOn(apiClient, 'createBooking').mockRejectedValue(new Error(conflictMessage));
    render(<BookingPanel />);

    fireEvent.change(screen.getByRole('textbox', { name: 'Resource' }), {
      target: { value: 'vehicle-1' },
    });
    fireEvent.change(screen.getByLabelText('Start'), {
      target: { value: '2026-11-01T10:15' },
    });
    fireEvent.change(screen.getByLabelText('End'), {
      target: { value: '2026-11-01T10:45' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Owner' }), {
      target: { value: 'operator-b' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Reserve' }));

    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(conflictMessage));
    expect(apiClient.createBooking).toHaveBeenCalledWith({
      resource: 'vehicle-1',
      start: new Date('2026-11-01T10:15').toISOString(),
      end: new Date('2026-11-01T10:45').toISOString(),
      owner: 'operator-b',
    });
  });
});
