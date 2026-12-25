import { z } from 'zod';
import { createCache } from '@/lib/cache';
import { getRuns, GitHubError, type RunInfo } from '@/lib/github/client';

const ownerSchema = z.string().min(1).max(39).regex(/^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/);
const repoSchema = z.string().min(1).max(100).regex(/^[A-Za-z0-9._-]+$/);
const paramsSchema = z.object({ owner: ownerSchema, repo: repoSchema });
const runsCache = createCache<RunInfo[]>();

interface RouteContext {
  params: Promise<{ owner: string; repo: string }>;
}

export async function GET(_request: Request, context: RouteContext): Promise<Response> {
  const params = paramsSchema.safeParse(await context.params);
  if (!params.success) {
    return Response.json({ error: 'Invalid owner or repository' }, { status: 400 });
  }

  const key = `${params.data.owner}/${params.data.repo}`;
  const cached = runsCache.get(key);
  if (cached !== undefined) return Response.json(cached);

  try {
    const runs = await getRuns(params.data.owner, params.data.repo);
    runsCache.set(key, runs);
    return Response.json(runs);
  } catch (error) {
    if (error instanceof GitHubError && (error.status === 403 || error.status === 429)) {
      return Response.json(
        { error: error.message },
        { status: 503, headers: { 'Retry-After': String(error.retryAfter ?? 60) } },
      );
    }
    throw error;
  }
}
