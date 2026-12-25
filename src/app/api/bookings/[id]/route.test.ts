// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { bookingService } from '@/lib/bookings/runtime';
import { DELETE } from './route';

vi.mock('@/lib/bookings/runtime', () => ({
  bookingService: {
    reserve: vi.fn(),
    listByResource: vi.fn(),
    delete: vi.fn(),
  },
}));

const mockedDelete = vi.mocked(bookingService.delete);

beforeEach(() => vi.clearAllMocks());

describe('DELETE /api/bookings/:id', () => {
  it('deletes an existing booking with status 204', async () => {
    mockedDelete.mockResolvedValue(true);
    const response = await DELETE(new Request('http://localhost/api/bookings/7', { method: 'DELETE' }), {
      params: Promise.resolve({ id: '7' }),
    });

    expect(response.status).toBe(204);
    expect(await response.text()).toBe('');
    expect(mockedDelete).toHaveBeenCalledWith(7);
  });

  it('returns 404 when the booking does not exist', async () => {
    mockedDelete.mockResolvedValue(false);
    const response = await DELETE(new Request('http://localhost/api/bookings/999', { method: 'DELETE' }), {
      params: Promise.resolve({ id: '999' }),
    });

    expect(response.status).toBe(404);
  });

  it('returns 404 for an invalid booking id', async () => {
    const response = await DELETE(new Request('http://localhost/api/bookings/nope', { method: 'DELETE' }), {
      params: Promise.resolve({ id: 'nope' }),
    });

    expect(response.status).toBe(404);
    expect(mockedDelete).not.toHaveBeenCalled();
  });

  it('returns 503 when the database is unreachable', async () => {
    mockedDelete.mockRejectedValue(Object.assign(new Error('connection failure'), { code: '08006' }));
    const response = await DELETE(new Request('http://localhost/api/bookings/7', { method: 'DELETE' }), {
      params: Promise.resolve({ id: '7' }),
    });

    expect(response.status).toBe(503);
  });
});
