import type { GraphJob } from '@/lib/graph';

const STATUSES: GraphJob['status'][] = ['success', 'success', 'in_progress', 'queued', 'failure'];
const LAYER_WIDTH = 20;

export function generateGraph(nodeCount: number): GraphJob[] {
  if (!Number.isSafeInteger(nodeCount) || nodeCount < 0) {
    throw new RangeError('nodeCount must be a non-negative safe integer.');
  }

  return Array.from({ length: nodeCount }, (_, index) => {
    const id = `job-${index + 1}`;
    return {
      id,
      name: `Job ${index + 1}`,
      status: STATUSES[index % STATUSES.length] ?? 'success',
      durationMs: (index % 90 + 10) * 1000,
      needs: index < LAYER_WIDTH ? [] : [`job-${index - LAYER_WIDTH + 1}`],
    };
  });
}
