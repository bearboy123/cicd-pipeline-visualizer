import type { Booking, BookingRepository } from './repo';

export type ReserveResult =
  | { ok: true; booking: Booking }
  | { ok: false; reason: 'invalid_range' | 'overlap'; message: string };

export interface BookingService {
  reserve(resource: string, start: string, end: string, owner: string): Promise<ReserveResult>;
  listByResource(resource: string): Promise<Booking[]>;
  delete(id: number): Promise<boolean>;
}

function parseRange(start: string, end: string): { start: string; end: string } | null {
  const startTime = Date.parse(start);
  const endTime = Date.parse(end);
  if (!Number.isFinite(startTime) || !Number.isFinite(endTime) || endTime <= startTime) {
    return null;
  }
  return { start: new Date(startTime).toISOString(), end: new Date(endTime).toISOString() };
}

function isExclusionViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === '23P01';
}

export function createBookingService(repository: BookingRepository): BookingService {
  return {
    listByResource: (resource) => repository.listByResource(resource),
    delete: (id) => repository.delete(id),
    async reserve(resource, start, end, owner): Promise<ReserveResult> {
      const range = parseRange(start, end);
      if (!range) {
        return {
          ok: false,
          reason: 'invalid_range',
          message: 'Start and end must be valid timestamps, and end must be after start.',
        };
      }

      const overlaps = await repository.findOverlaps(resource, range.start, range.end);
      if (overlaps.length > 0) {
        return {
          ok: false,
          reason: 'overlap',
          message: 'The requested time overlaps an existing booking.',
        };
      }

      try {
        const booking = await repository.create({ resource, ...range, owner });
        return { ok: true, booking };
      } catch (error) {
        if (isExclusionViolation(error)) {
          return {
            ok: false,
            reason: 'overlap',
            message: 'The requested time overlaps an existing booking.',
          };
        }
        throw error;
      }
    },
  };
}
