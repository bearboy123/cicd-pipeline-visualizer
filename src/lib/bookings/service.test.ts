import { describe, expect, it, vi } from 'vitest';
import type { Booking, BookingRepository, NewBooking } from './repo';
import { createBookingService } from './service';

const existingBooking: Booking = {
  id: 1,
  resource: 'vehicle-1',
  start: '2026-10-31T10:00:00.000Z',
  end: '2026-10-31T11:00:00.000Z',
  owner: 'operator-a',
  createdAt: '2026-10-30T00:00:00.000Z',
};

function createHarness(existing: Booking[] = []) {
  const records = [...existing];
  const repository: BookingRepository = {
    create: vi.fn(async (input: NewBooking) => {
      const booking = {
        id: records.length + 1,
        ...input,
        createdAt: '2026-10-30T00:00:00.000Z',
      };
      records.push(booking);
      return booking;
    }),
    findOverlaps: vi.fn(async (resource, start, end) => {
      const rangeStart = Date.parse(start);
      const rangeEnd = Date.parse(end);
      return records.filter((booking) =>
        booking.resource === resource
        && Date.parse(booking.start) < rangeEnd
        && Date.parse(booking.end) > rangeStart,
      );
    }),
    listByResource: vi.fn(async (resource) => records.filter((booking) => booking.resource === resource)),
    delete: vi.fn(async (id) => {
      const index = records.findIndex((booking) => booking.id === id);
      if (index < 0) return false;
      records.splice(index, 1);
      return true;
    }),
  };
  return { repository, service: createBookingService(repository) };
}

const overlappingCases = [
  {
    name: 'equal interval',
    start: '2026-10-31T10:00:00.000Z',
    end: '2026-10-31T11:00:00.000Z',
  },
  {
    name: 'new interval nested inside existing interval',
    start: '2026-10-31T10:15:00.000Z',
    end: '2026-10-31T10:45:00.000Z',
  },
  {
    name: 'new interval contains existing interval',
    start: '2026-10-31T09:00:00.000Z',
    end: '2026-10-31T12:00:00.000Z',
  },
  {
    name: 'partial overlap at the start',
    start: '2026-10-31T09:30:00.000Z',
    end: '2026-10-31T10:30:00.000Z',
  },
  {
    name: 'partial overlap at the end',
    start: '2026-10-31T10:30:00.000Z',
    end: '2026-10-31T11:30:00.000Z',
  },
];

describe('booking service', () => {
  it.each(overlappingCases)('rejects an overlapping $name', async ({ start, end }) => {
    const { service, repository } = createHarness([existingBooking]);

    const result = await service.reserve('vehicle-1', start, end, 'operator-b');

    expect(result).toMatchObject({ ok: false, reason: 'overlap' });
    expect(repository.create).not.toHaveBeenCalled();
  });

  it.each([
    {
      name: 'starts when an existing interval ends',
      start: '2026-10-31T11:00:00.000Z',
      end: '2026-10-31T12:00:00.000Z',
    },
    {
      name: 'ends when an existing interval starts',
      start: '2026-10-31T09:00:00.000Z',
      end: '2026-10-31T10:00:00.000Z',
    },
  ])('allows a new interval that $name', async ({ start, end }) => {
    const { service } = createHarness([existingBooking]);

    const result = await service.reserve('vehicle-1', start, end, 'operator-b');

    expect(result).toMatchObject({ ok: true, booking: { start, end } });
  });

  it('allows an overlapping time range for a different resource', async () => {
    const { service } = createHarness([existingBooking]);

    const result = await service.reserve(
      'vehicle-2',
      '2026-10-31T10:00:00.000Z',
      '2026-10-31T11:00:00.000Z',
      'operator-b',
    );

    expect(result.ok).toBe(true);
  });

  it('maps a concurrent database exclusion violation to an overlap result', async () => {
    const { service, repository } = createHarness();
    vi.mocked(repository.create).mockRejectedValue(Object.assign(new Error('exclusion violation'), { code: '23P01' }));

    const result = await service.reserve(
      'vehicle-1',
      '2026-10-31T10:00:00.000Z',
      '2026-10-31T11:00:00.000Z',
      'operator-a',
    );

    expect(result).toMatchObject({ ok: false, reason: 'overlap' });
  });

  it.each([
    { name: 'end before start', start: '2026-10-31T11:00:00Z', end: '2026-10-31T10:00:00Z' },
    { name: 'zero duration', start: '2026-10-31T10:00:00Z', end: '2026-10-31T10:00:00Z' },
    { name: 'invalid timestamp', start: 'not-a-date', end: '2026-10-31T11:00:00Z' },
  ])('rejects an invalid range with $name', async ({ start, end }) => {
    const { service, repository } = createHarness();

    const result = await service.reserve('vehicle-1', start, end, 'operator-a');

    expect(result).toMatchObject({ ok: false, reason: 'invalid_range' });
    expect(repository.findOverlaps).not.toHaveBeenCalled();
    expect(repository.create).not.toHaveBeenCalled();
  });
});
