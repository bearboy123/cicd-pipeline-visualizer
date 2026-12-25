import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GitHubError, getJobs, getRuns } from './client';

function mockResponse(status: number, body: unknown, headers: Record<string, string> = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (name: string) => headers[name.toLowerCase()] ?? null },
    json: async () => body,
  };
}

describe('GitHub client', () => {
  beforeEach(() => {
    vi.stubEnv('GITHUB_TOKEN', 'test-token');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('getRuns maps workflow runs and calls the runs endpoint with the token', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      mockResponse(200, {
        workflow_runs: [
          { id: 1, name: 'CI', status: 'completed', conclusion: 'success', created_at: '2026-10-01T00:00:00Z', head_branch: 'main' },
        ],
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const runs = await getRuns('octo', 'demo');

    expect(fetchMock.mock.calls[0]?.[0]).toBe('https://api.github.com/repos/octo/demo/actions/runs');
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({
      headers: expect.objectContaining({ Authorization: 'Bearer test-token' }),
    });
    expect(runs).toEqual([
      { id: 1, name: 'CI', status: 'completed', conclusion: 'success', createdAt: '2026-10-01T00:00:00Z', headBranch: 'main' },
    ]);
  });

  it('getJobs maps jobs and calls the jobs endpoint', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      mockResponse(200, {
        jobs: [
          { id: 10, name: 'build', status: 'completed', conclusion: 'success', started_at: 'a', completed_at: 'b' },
        ],
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const jobs = await getJobs('octo', 'demo', 1);

    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      'https://api.github.com/repos/octo/demo/actions/runs/1/jobs',
    );
    expect(jobs).toEqual([
      { id: 10, name: 'build', status: 'completed', conclusion: 'success', startedAt: 'a', completedAt: 'b', needs: [] },
    ]);
  });

  it('throws GitHubError with status 404 when the repo is not found', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(mockResponse(404, { message: 'Not Found' })));

    const err = await getRuns('octo', 'missing').catch((e: unknown) => e);

    expect(err).toBeInstanceOf(GitHubError);
    expect(err).toMatchObject({ status: 404, retryAfter: null });
  });

  it('throws GitHubError with retryAfter on a 403 rate limit', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        mockResponse(403, { message: 'API rate limit exceeded' }, { 'retry-after': '60' }),
      ),
    );

    const err = await getJobs('octo', 'demo', 1).catch((e: unknown) => e);

    expect(err).toBeInstanceOf(GitHubError);
    expect(err).toMatchObject({ status: 403, retryAfter: 60 });
  });

  describe('workflow dependencies', () => {
    const jobs = [
      { id: 1, name: 'build', status: 'completed', conclusion: 'success', started_at: null, completed_at: null },
      { id: 2, name: 'test (ubuntu)', status: 'completed', conclusion: 'success', started_at: null, completed_at: null },
      { id: 3, name: 'test (windows)', status: 'completed', conclusion: 'success', started_at: null, completed_at: null },
      { id: 4, name: 'Deploy', status: 'queued', conclusion: null, started_at: null, completed_at: null },
    ];
    const workflow = [
      'jobs:',
      '  build:',
      '    runs-on: ubuntu-latest',
      '  test:',
      '    needs: build',
      '  deploy:',
      '    name: Deploy',
      '    needs: [test]',
    ].join('\n');

    function stubGitHub(contents: ReturnType<typeof mockResponse>) {
      const fetchMock = vi.fn(async (url: string) => {
        if (url.endsWith('/actions/runs/7/jobs')) return mockResponse(200, { jobs });
        if (url.endsWith('/actions/runs/7')) {
          return mockResponse(200, { path: '.github/workflows/ci.yml', head_sha: 'abc123' });
        }
        return contents;
      });
      vi.stubGlobal('fetch', fetchMock);
      return fetchMock;
    }

    it('maps workflow needs, including matrix jobs and string needs, to job ids', async () => {
      const fetchMock = stubGitHub(
        mockResponse(200, { encoding: 'base64', content: Buffer.from(workflow).toString('base64') }),
      );

      const result = await getJobs('octo', 'demo', 7);

      expect(result.map((job) => [job.id, job.needs])).toEqual([
        [1, []],
        [2, ['1']],
        [3, ['1']],
        [4, ['2', '3']],
      ]);
      expect(fetchMock).toHaveBeenCalledWith(
        'https://api.github.com/repos/octo/demo/contents/.github/workflows/ci.yml?ref=abc123',
        expect.anything(),
      );
    });

    it('returns jobs without dependencies when the workflow file cannot be read', async () => {
      stubGitHub(mockResponse(404, { message: 'Not Found' }));

      const result = await getJobs('octo', 'demo', 7);

      expect(result).toHaveLength(4);
      expect(result.every((job) => job.needs.length === 0)).toBe(true);
    });

    it('returns jobs without dependencies when the workflow YAML is invalid', async () => {
      stubGitHub(
        mockResponse(200, { encoding: 'base64', content: Buffer.from('jobs: [unclosed').toString('base64') }),
      );

      const result = await getJobs('octo', 'demo', 7);

      expect(result.every((job) => job.needs.length === 0)).toBe(true);
    });
  });
});
