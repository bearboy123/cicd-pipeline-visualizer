import { z } from 'zod';
import { createCache } from '@/lib/cache';
import { getJobs, GitHubError } from '@/lib/github/client';
import { buildGraph, type Graph, type GraphJob, type GraphStatus } from '@/lib/graph';

const runIdSchema = z.string().regex(/^[1-9]\d*$/).transform(Number).refine(Number.isSafeInteger);
const ownerSchema = z.string().regex(/^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/);
const repoNameSchema = z.string().min(1).max(100).regex(/^[A-Za-z0-9._-]+$/);
const repoSchema = z
  .string()
  .transform((value) => value.split('/'))
  .pipe(z.tuple([ownerSchema, repoNameSchema]));
const graphCache = createCache<Graph>();

interface RouteContext {
  params: Promise<{ id: string }>;
}

function mapStatus(status: string, conclusion: string | null): GraphStatus {
  if (status !== 'completed') {
    return status === 'in_progress' ? 'in_progress' : 'queued';
  }
  if (conclusion === 'success') return 'success';
  if (conclusion === 'neutral' || conclusion === 'skipped') return 'skipped';
  if (conclusion === 'failure' || conclusion === 'cancelled' || conclusion === 'timed_out' || conclusion === 'action_required') {
    return 'failure';
  }
  return 'queued';
}

function getDurationMs(startedAt: string | null, completedAt: string | null): number {
  if (!startedAt || !completedAt) return 0;
  const duration = Date.parse(completedAt) - Date.parse(startedAt);
  return Number.isFinite(duration) ? Math.max(0, duration) : 0;
}

export async function GET(request: Request, context: RouteContext): Promise<Response> {
  const [{ id }, repoValue] = await Promise.all([
    context.params,
    Promise.resolve(new URL(request.url).searchParams.get('repo')),
  ]);
  const parsedId = runIdSchema.safeParse(id);
  const parsedRepo = repoSchema.safeParse(repoValue);
  if (!parsedId.success || !parsedRepo.success) {
    return Response.json({ error: 'Invalid run id or repository' }, { status: 400 });
  }

  const [owner, repo] = parsedRepo.data;
  const key = `${owner}/${repo}/${parsedId.data}`;
  const cached = graphCache.get(key);
  if (cached !== undefined) return Response.json(cached);

  try {
    const jobs = await getJobs(owner, repo, parsedId.data);
    const graphJobs: GraphJob[] = jobs.map((job) => ({
      id: String(job.id),
      name: job.name,
      status: mapStatus(job.status, job.conclusion),
      durationMs: getDurationMs(job.startedAt, job.completedAt),
      needs: job.needs,
    }));
    const graph = buildGraph(graphJobs);
    graphCache.set(key, graph);
    return Response.json(graph);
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
