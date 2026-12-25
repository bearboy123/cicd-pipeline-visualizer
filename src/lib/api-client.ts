import graphFixture from '@/mocks/graph.json';
import runsFixture from '@/mocks/runs.json';
import bookingsFixture from '@/mocks/bookings.json';
import { z } from 'zod';
import { graphSchema, runStatusSchema, type Graph, type GraphStatus } from '@/lib/graph';

export type RunStatus = GraphStatus;

export interface RunSummary {
  id: string;
  name: string;
  status: RunStatus;
  createdAt: string;
}

export type GraphData = Omit<Graph, 'nodes'> & {
  runId: string;
  nodes: Array<Graph['nodes'][number] & { x: number; y: number }>;
};

export interface Booking {
  id: number;
  resource: string;
  start: string;
  end: string;
  owner: string;
  createdAt: string;
}

export type NewBooking = Omit<Booking, 'id' | 'createdAt'>;

const runSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  status: runStatusSchema,
  createdAt: z.string(),
});
const runSummariesSchema = z.array(runSummarySchema);
const githubRunSchema = z.object({
  id: z.union([z.string(), z.number()]),
  name: z.string(),
  status: z.string(),
  conclusion: z.string().nullable().optional(),
  createdAt: z.string(),
  headBranch: z.string().nullable().optional(),
});
const githubRunsSchema = z.array(githubRunSchema);
const bookingSchema = z.object({
  id: z.number().int().positive(),
  resource: z.string(),
  start: z.string(),
  end: z.string(),
  owner: z.string(),
  createdAt: z.string(),
});
const bookingsSchema = z.array(bookingSchema);
const mockBookings: Booking[] = bookingsSchema.parse(bookingsFixture);
const errorResponseSchema = z.object({
  error: z.string().optional(),
  message: z.string().optional(),
});

export function isMockMode(): boolean {
  return process.env.NEXT_PUBLIC_USE_MOCKS === 'true';
}

async function fetchJson<T>(url: string, schema: z.ZodType<T>, init?: RequestInit): Promise<T> {
  const res = init ? await fetch(url, init) : await fetch(url);
  if (!res.ok) {
    let message = `Request failed with status ${res.status}`;
    try {
      const errorBody = errorResponseSchema.safeParse(await res.json());
      if (errorBody.success) {
        message = errorBody.data.error ?? errorBody.data.message ?? message;
      }
    } catch {
      // Keep the status-based message when the server does not return JSON.
    }
    throw new Error(message);
  }
  return schema.parse(await res.json());
}

function mapRunStatus(status: string, conclusion?: string | null): RunStatus {
  if (status === 'in_progress') return 'in_progress';
  if (status === 'queued' || status === 'requested' || status === 'waiting' || status === 'pending') {
    return 'queued';
  }
  if (status === 'completed') {
    if (conclusion === 'success') return 'success';
    if (conclusion === 'neutral' || conclusion === 'skipped') return 'skipped';
    if (conclusion === 'failure' || conclusion === 'cancelled' || conclusion === 'timed_out' || conclusion === 'action_required') {
      return 'failure';
    }
  }
  return 'queued';
}

function withGraphMetadata(
  graph: Graph,
  runId: string,
  positionedNodes?: Array<{ id: string; x: number; y: number }>,
): GraphData {
  return {
    runId,
    nodes: graph.nodes.map((node, index) => {
      const position = positionedNodes?.find((candidate) => candidate.id === node.id);
      return {
        ...node,
        x: position?.x ?? index * 250,
        y: position?.y ?? index * 100,
      };
    }),
    edges: graph.edges,
  };
}

export async function getRuns(repo: string): Promise<RunSummary[]> {
  if (isMockMode()) {
    return runSummariesSchema.parse(runsFixture);
  }
  const [owner = '', name = ''] = repo.split('/');
  const runs = await fetchJson(
    `/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/runs`,
    githubRunsSchema,
  );
  return runs.map((run) => ({
    id: String(run.id),
    name: run.name,
    status: mapRunStatus(run.status, run.conclusion),
    createdAt: run.createdAt,
  }));
}

export async function getGraph(repo: string, runId: string): Promise<GraphData> {
  if (isMockMode()) {
    const graph = graphSchema.parse(graphFixture);
    return withGraphMetadata(graph, runId, graphFixture.nodes);
  }
  const graph = await fetchJson(
    `/api/runs/${encodeURIComponent(runId)}/graph?repo=${encodeURIComponent(repo)}`,
    graphSchema,
  );
  return withGraphMetadata(graph, runId);
}

export async function getBookings(resource: string): Promise<Booking[]> {
  if (isMockMode()) {
    return mockBookings.filter((booking) => booking.resource === resource).map((booking) => ({ ...booking }));
  }
  return fetchJson(
    `/api/bookings?resource=${encodeURIComponent(resource)}`,
    bookingsSchema,
  );
}

export async function createBooking(input: NewBooking): Promise<Booking> {
  if (isMockMode()) {
    const start = Date.parse(input.start);
    const end = Date.parse(input.end);
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
      throw new Error('Start and end must be valid timestamps, and end must be after start.');
    }

    const overlaps = mockBookings.some((booking) =>
      booking.resource === input.resource
      && Date.parse(booking.start) < end
      && Date.parse(booking.end) > start,
    );
    if (overlaps) throw new Error('The requested time overlaps an existing booking.');

    const booking = bookingSchema.parse({
      ...input,
      id: Math.max(0, ...mockBookings.map((item) => item.id)) + 1,
      createdAt: new Date().toISOString(),
    });
    mockBookings.push(booking);
    return booking;
  }

  return fetchJson('/api/bookings', bookingSchema, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
}
