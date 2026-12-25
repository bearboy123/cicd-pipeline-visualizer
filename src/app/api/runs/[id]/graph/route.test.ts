// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getJobs, GitHubError } from '@/lib/github/client';
import { GET } from './route';

vi.mock('@/lib/github/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/github/client')>();
  return { ...actual, getRuns: vi.fn(), getJobs: vi.fn() };
});

const mockedGetJobs = vi.mocked(getJobs);

describe('GET /api/runs/:id/graph', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns a graph for a valid run and repository', async () => {
    mockedGetJobs.mockResolvedValue([
      {
        id: 10,
        name: 'Build',
        status: 'completed',
        conclusion: 'success',
        startedAt: '2026-10-01T00:00:00Z',
        completedAt: '2026-10-01T00:00:02Z',
        needs: [],
      },
    ]);

    const response = await GET(
      new Request('http://localhost/api/runs/42/graph?repo=octo/demo'),
      { params: Promise.resolve({ id: '42' }) },
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      nodes: [{ id: '10', label: 'Build', status: 'success', durationMs: 2000 }],
      edges: [],
    });
    expect(mockedGetJobs).toHaveBeenCalledWith('octo', 'demo', 42);
  });

  it('returns 400 for an invalid run id', async () => {
    const response = await GET(
      new Request('http://localhost/api/runs/not-a-number/graph?repo=octo/demo'),
      { params: Promise.resolve({ id: 'not-a-number' }) },
    );

    expect(response.status).toBe(400);
    expect(mockedGetJobs).not.toHaveBeenCalled();
  });

  it('returns 400 for a malformed repository query', async () => {
    const response = await GET(
      new Request('http://localhost/api/runs/42/graph?repo=octo'),
      { params: Promise.resolve({ id: '42' }) },
    );

    expect(response.status).toBe(400);
    expect(mockedGetJobs).not.toHaveBeenCalled();
  });

  it('caches successful graph results for the same run', async () => {
    mockedGetJobs.mockResolvedValue([]);
    const request = () => GET(
      new Request('http://localhost/api/runs/43/graph?repo=octo/cache-check'),
      { params: Promise.resolve({ id: '43' }) },
    );

    await request();
    await request();

    expect(mockedGetJobs).toHaveBeenCalledTimes(1);
  });

  it('maps a GitHub 429 response to 503 with Retry-After', async () => {
    mockedGetJobs.mockRejectedValue(new GitHubError('Rate limited', 429, 12));
    const response = await GET(
      new Request('http://localhost/api/runs/44/graph?repo=octo/rate-limited'),
      { params: Promise.resolve({ id: '44' }) },
    );

    expect(response.status).toBe(503);
    expect(response.headers.get('Retry-After')).toBe('12');
    expect(await response.json()).toEqual({ error: 'Rate limited' });
  });
});
