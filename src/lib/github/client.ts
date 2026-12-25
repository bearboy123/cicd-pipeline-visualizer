import { parse } from 'yaml';
import { z } from 'zod';

const GITHUB_API = 'https://api.github.com';

export class GitHubError extends Error {
  status: number;
  retryAfter: number | null;

  constructor(message: string, status: number, retryAfter: number | null) {
    super(message);
    this.name = 'GitHubError';
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

export interface RunInfo {
  id: number;
  name: string;
  status: string;
  conclusion: string | null;
  createdAt: string;
  headBranch: string | null;
}

export interface JobInfo {
  id: number;
  name: string;
  status: string;
  conclusion: string | null;
  startedAt: string | null;
  completedAt: string | null;
  /** GitHub job ids (as strings) this job depends on, resolved from the workflow file's `needs`. */
  needs: string[];
}

interface RawRun {
  id: number;
  name: string | null;
  status: string;
  conclusion: string | null;
  created_at: string;
  head_branch: string | null;
}

interface RawJob {
  id: number;
  name: string;
  status: string;
  conclusion: string | null;
  started_at: string | null;
  completed_at: string | null;
}

const workflowSchema = z.object({
  jobs: z.record(
    z.string(),
    z.object({
      name: z.string().optional(),
      needs: z.union([z.string(), z.array(z.string())]).optional(),
    }),
  ),
});
type WorkflowJobs = z.infer<typeof workflowSchema>['jobs'];

function buildHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  const token = process.env.GITHUB_TOKEN;
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

function parseRetryAfter(value: string | null): number | null {
  if (!value) return null;
  const seconds = Number(value);
  return Number.isFinite(seconds) && seconds >= 0 ? seconds : null;
}

async function request<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: buildHeaders() });
  if (!res.ok) {
    throw new GitHubError(
      `GitHub API responded with ${res.status}`,
      res.status,
      parseRetryAfter(res.headers.get('retry-after')),
    );
  }
  return (await res.json()) as T;
}

export async function getRuns(owner: string, repo: string): Promise<RunInfo[]> {
  const url = `${GITHUB_API}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/actions/runs`;
  const body = await request<{ workflow_runs: RawRun[] }>(url);
  return body.workflow_runs.map((run) => ({
    id: run.id,
    name: run.name ?? `Run ${run.id}`,
    status: run.status,
    conclusion: run.conclusion,
    createdAt: run.created_at,
    headBranch: run.head_branch,
  }));
}

export async function getJobs(owner: string, repo: string, runId: number | string): Promise<JobInfo[]> {
  const base = `${GITHUB_API}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/actions/runs/${encodeURIComponent(String(runId))}`;
  const body = await request<{ jobs: RawJob[] }>(`${base}/jobs`);
  let needsByJobId = new Map<number, string[]>();
  try {
    needsByJobId = await resolveNeeds(owner, repo, base, body.jobs);
  } catch {
    // Dependency metadata is optional; render the jobs without edges.
  }
  return body.jobs.map((job) => ({
    id: job.id,
    name: job.name,
    status: job.status,
    conclusion: job.conclusion,
    startedAt: job.started_at,
    completedAt: job.completed_at,
    needs: needsByJobId.get(job.id) ?? [],
  }));
}

// Matrix jobs are reported as "<name> (<matrix values>)".
function workflowKeyFor(jobName: string, jobs: WorkflowJobs): string | undefined {
  for (const [key, definition] of Object.entries(jobs)) {
    const displayName = definition.name ?? key;
    if (jobName === displayName || jobName === key || jobName.startsWith(`${displayName} (`)) {
      return key;
    }
  }
  return undefined;
}

async function resolveNeeds(
  owner: string,
  repo: string,
  runUrl: string,
  jobs: RawJob[],
): Promise<Map<number, string[]>> {
  const run = await request<{ path?: string; head_sha?: string }>(runUrl);
  const workflowPath = run.path?.split('@')[0];
  if (!workflowPath || !run.head_sha) return new Map();

  const encodedPath = workflowPath.split('/').map(encodeURIComponent).join('/');
  const file = await request<{ content?: string; encoding?: string }>(
    `${GITHUB_API}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodedPath}?ref=${encodeURIComponent(run.head_sha)}`,
  );
  if (file.encoding !== 'base64' || !file.content) return new Map();

  const workflow = workflowSchema.safeParse(parse(Buffer.from(file.content, 'base64').toString('utf8')));
  if (!workflow.success) return new Map();

  const keyByJobId = new Map<number, string>();
  const jobIdsByKey = new Map<string, string[]>();
  for (const job of jobs) {
    const key = workflowKeyFor(job.name, workflow.data.jobs);
    if (!key) continue;
    keyByJobId.set(job.id, key);
    jobIdsByKey.set(key, [...(jobIdsByKey.get(key) ?? []), String(job.id)]);
  }

  const needsByJobId = new Map<number, string[]>();
  for (const [jobId, key] of keyByJobId) {
    const declared = workflow.data.jobs[key]?.needs ?? [];
    const needKeys = typeof declared === 'string' ? [declared] : declared;
    needsByJobId.set(jobId, needKeys.flatMap((needKey) => jobIdsByKey.get(needKey) ?? []));
  }
  return needsByJobId;
}
