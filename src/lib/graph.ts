import { z } from 'zod';

export const runStatusSchema = z.enum(['success', 'failure', 'in_progress', 'queued', 'skipped']);
export type GraphStatus = z.infer<typeof runStatusSchema>;

export const graphNodeSchema = z.object({
  id: z.string(),
  label: z.string(),
  status: runStatusSchema,
  durationMs: z.number().nonnegative(),
});
export type GraphNode = z.infer<typeof graphNodeSchema>;

export const graphEdgeSchema = z.object({
  source: z.string(),
  target: z.string(),
});
export type GraphEdge = z.infer<typeof graphEdgeSchema>;

export const graphSchema = z.object({
  nodes: z.array(graphNodeSchema),
  edges: z.array(graphEdgeSchema),
});
export type Graph = z.infer<typeof graphSchema>;

export const graphJobSchema = z.object({
  id: z.string(),
  name: z.string(),
  status: runStatusSchema,
  durationMs: z.number().nonnegative(),
  needs: z.array(z.string()),
});
export type GraphJob = z.infer<typeof graphJobSchema>;

/**
 * Builds nodes and edges from jobs. Each job's `needs` names the jobs it
 * depends on; an edge runs from the dependency to the dependent job.
 * Dependencies that do not match a job id are ignored.
 */
export function buildGraph(jobs: GraphJob[]): Graph {
  const ids = new Set(jobs.map((job) => job.id));

  const nodes: GraphNode[] = jobs.map((job) => ({
    id: job.id,
    label: job.name,
    status: job.status,
    durationMs: job.durationMs,
  }));

  const edges: GraphEdge[] = [];
  for (const job of jobs) {
    for (const need of job.needs) {
      if (ids.has(need)) {
        edges.push({ source: need, target: job.id });
      }
    }
  }

  return { nodes, edges };
}
