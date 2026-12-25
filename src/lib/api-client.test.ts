import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createBooking, getBookings, getGraph, getRuns } from './api-client';

describe('API client', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_USE_MOCKS', 'false');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('returns mock fixtures when mock mode is enabled', async () => {
    vi.stubEnv('NEXT_PUBLIC_USE_MOCKS', 'true');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const runs = await getRuns('octo/demo');
    const graph = await getGraph('octo/demo', '101');

    expect(runs).toHaveLength(3);
    expect(graph.runId).toBe('101');
    expect(graph.nodes).toHaveLength(5);
    expect(graph.nodes[0]).toMatchObject({ x: 0, y: 100 });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('loads mock bookings by resource and rejects overlapping mock reservations', async () => {
    vi.stubEnv('NEXT_PUBLIC_USE_MOCKS', 'true');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const bookings = await getBookings('vehicle-1');
    expect(bookings).toHaveLength(1);
    expect(bookings[0]?.owner).toBe('operator-a');

    await expect(createBooking({
      resource: 'vehicle-1',
      start: '2026-11-01T10:15:00.000Z',
      end: '2026-11-01T10:45:00.000Z',
      owner: 'operator-b',
    })).rejects.toThrow('The requested time overlaps an existing booking.');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('validates and maps live run responses', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      Response.json([
        {
          id: 101,
          name: 'CI',
          status: 'completed',
          conclusion: 'success',
          createdAt: '2026-10-28T08:00:00Z',
          headBranch: 'main',
        },
      ]),
    );
    vi.stubGlobal('fetch', fetchMock);

    const runs = await getRuns('octo/demo');

    expect(fetchMock).toHaveBeenCalledWith('/api/repos/octo/demo/runs');
    expect(runs).toEqual([
      { id: '101', name: 'CI', status: 'success', createdAt: '2026-10-28T08:00:00Z' },
    ]);
  });

  it('validates live graphs and adds UI metadata', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        Response.json({
          nodes: [{ id: 'build', label: 'Build', status: 'success', durationMs: 2000 }],
          edges: [],
        }),
      ),
    );

    const graph = await getGraph('octo/demo', '101');

    expect(graph).toEqual({
      runId: '101',
      nodes: [{ id: 'build', label: 'Build', status: 'success', durationMs: 2000, x: 0, y: 0 }],
      edges: [],
    });
  });

  it('rejects invalid graph responses with a Zod validation error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        Response.json({ nodes: [{ id: 'bad', label: 'Bad', status: 'unknown', durationMs: -1 }], edges: [] }),
      ),
    );

    await expect(getGraph('octo/demo', '101')).rejects.toMatchObject({ name: 'ZodError' });
  });

  it('throws the server error message for non-2xx responses', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      Response.json({ error: 'GitHub rate limit exceeded' }, { status: 503 }),
    ));

    await expect(getRuns('octo/demo')).rejects.toThrow('GitHub rate limit exceeded');
  });
});
