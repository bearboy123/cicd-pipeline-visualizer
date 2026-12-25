// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getRuns, GitHubError } from '@/lib/github/client';
import { GET } from './route';

vi.mock('@/lib/github/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/github/client')>();
  return { ...actual, getRuns: vi.fn(), getJobs: vi.fn() };
});

const mockedGetRuns = vi.mocked(getRuns);

describe('GET /api/repos/:owner/:repo/runs', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns runs for a valid repository', async () => {
    const runs = [{ id: 1, name: 'CI', status: 'completed', conclusion: 'success', createdAt: '2026-10-01T00:00:00Z', headBranch: 'main' }];
    mockedGetRuns.mockResolvedValue(runs);

    const response = await GET(new Request('http://localhost/api/repos/octo/demo/runs'), {
      params: Promise.resolve({ owner: 'octo', repo: 'demo' }),
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(runs);
    expect(mockedGetRuns).toHaveBeenCalledWith('octo', 'demo');
  });

  it('returns 400 for invalid repository parameters', async () => {
    const response = await GET(new Request('http://localhost/api/repos/bad%20owner/demo/runs'), {
      params: Promise.resolve({ owner: 'bad owner', repo: 'demo' }),
    });

    expect(response.status).toBe(400);
    expect(mockedGetRuns).not.toHaveBeenCalled();
  });

  it('caches successful results for the same repository', async () => {
    mockedGetRuns.mockResolvedValue([]);
    const request = () => GET(new Request('http://localhost/api/repos/octo/cache-check/runs'), {
      params: Promise.resolve({ owner: 'octo', repo: 'cache-check' }),
    });

    await request();
    await request();

    expect(mockedGetRuns).toHaveBeenCalledTimes(1);
  });

  it.each([
    { status: 403, retryAfter: 30 },
    { status: 429, retryAfter: null },
  ])('maps GitHub $status to 503 with Retry-After', async ({ status, retryAfter }) => {
    mockedGetRuns.mockRejectedValue(new GitHubError('Rate limited', status, retryAfter));
    const response = await GET(new Request(`http://localhost/api/repos/octo/rate-${status}/runs`), {
      params: Promise.resolve({ owner: 'octo', repo: `rate-${status}` }),
    });

    expect(response.status).toBe(503);
    expect(response.headers.get('Retry-After')).toBe(String(retryAfter ?? 60));
    expect(await response.json()).toEqual({ error: 'Rate limited' });
  });
});
