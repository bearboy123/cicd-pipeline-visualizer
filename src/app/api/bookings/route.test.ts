// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Booking } from '@/lib/bookings/repo';
import { bookingService } from '@/lib/bookings/runtime';
import { GET, POST } from './route';

vi.mock('@/lib/bookings/runtime', () => ({
  bookingService: {
    reserve: vi.fn(),
    listByResource: vi.fn(),
    delete: vi.fn(),
  },
}));

const booking: Booking = {
  id: 1,
  resource: 'vehicle-1',
  start: '2026-10-31T10:00:00.000Z',
  end: '2026-10-31T11:00:00.000Z',
  owner: 'operator-a',
  createdAt: '2026-10-30T00:00:00.000Z',
};

const mockedService = {
  reserve: vi.mocked(bookingService.reserve),
  listByResource: vi.mocked(bookingService.listByResource),
};

beforeEach(() => vi.clearAllMocks());

describe('booking collection route', () => {
  it('creates a booking with status 201', async () => {
    mockedService.reserve.mockResolvedValue({ ok: true, booking });
    const response = await POST(new Request('http://localhost/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        resource: booking.resource,
        start: booking.start,
        end: booking.end,
        owner: booking.owner,
      }),
    }));

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual(booking);
    expect(mockedService.reserve).toHaveBeenCalledWith(
      booking.resource,
      booking.start,
      booking.end,
      booking.owner,
    );
  });

  it('returns 409 with the conflict message for an overlapping booking', async () => {
    mockedService.reserve.mockResolvedValue({
      ok: false,
      reason: 'overlap',
      message: 'The requested time overlaps an existing booking.',
    });
    const response = await POST(new Request('http://localhost/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resource: 'vehicle-1', start: booking.start, end: booking.end, owner: 'operator-b' }),
    }));

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: 'The requested time overlaps an existing booking.' });
  });

  it('returns 400 for invalid booking data', async () => {
    const response = await POST(new Request('http://localhost/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resource: '', start: booking.start, end: booking.end, owner: 'operator-a' }),
    }));

    expect(response.status).toBe(400);
    expect(mockedService.reserve).not.toHaveBeenCalled();
  });

  it('returns 400 for an invalid time range reported by the service', async () => {
    mockedService.reserve.mockResolvedValue({
      ok: false,
      reason: 'invalid_range',
      message: 'Start and end must be valid timestamps, and end must be after start.',
    });
    const response = await POST(new Request('http://localhost/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resource: 'vehicle-1', start: booking.start, end: booking.end, owner: 'operator-a' }),
    }));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Start and end must be valid timestamps, and end must be after start.' });
  });

  it('lists bookings for a resource', async () => {
    mockedService.listByResource.mockResolvedValue([booking]);
    const response = await GET(new Request('http://localhost/api/bookings?resource=vehicle-1'));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([booking]);
    expect(mockedService.listByResource).toHaveBeenCalledWith('vehicle-1');
  });

  it('returns 400 when the resource query is missing', async () => {
    const response = await GET(new Request('http://localhost/api/bookings'));

    expect(response.status).toBe(400);
    expect(mockedService.listByResource).not.toHaveBeenCalled();
  });

  it('returns 503 without connection details when the database is unreachable on GET', async () => {
    mockedService.listByResource.mockRejectedValue(
      Object.assign(new Error('connect ECONNREFUSED 10.0.0.5:5432'), { code: 'ECONNREFUSED' }),
    );
    const response = await GET(new Request('http://localhost/api/bookings?resource=vehicle-1'));

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: 'Booking database is unavailable.' });
  });

  it('returns 503 when the database is unreachable on POST', async () => {
    mockedService.reserve.mockRejectedValue(Object.assign(new Error('terminating'), { code: '57P01' }));
    const response = await POST(new Request('http://localhost/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resource: 'vehicle-1', start: booking.start, end: booking.end, owner: 'operator-a' }),
    }));

    expect(response.status).toBe(503);
  });

  it('does not convert unrelated errors into 503', async () => {
    mockedService.listByResource.mockRejectedValue(new Error('unexpected bug'));

    await expect(GET(new Request('http://localhost/api/bookings?resource=vehicle-1'))).rejects.toThrow('unexpected bug');
  });
});
