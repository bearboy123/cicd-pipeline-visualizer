import { describe, expect, it } from 'vitest';
import { buildGraph, type GraphJob } from './graph';

function job(id: string, needs: string[] = []): GraphJob {
  return { id, name: id, status: 'success', durationMs: 1000, needs };
}

describe('buildGraph', () => {
  const cases: Array<{
    name: string;
    jobs: GraphJob[];
    nodeIds: string[];
    edges: Array<[string, string]>;
  }> = [
    {
      name: 'no dependencies gives nodes and no edges',
      jobs: [job('a'), job('b'), job('c')],
      nodeIds: ['a', 'b', 'c'],
      edges: [],
    },
    {
      name: 'a chain gives edges in order',
      jobs: [job('a'), job('b', ['a']), job('c', ['b'])],
      nodeIds: ['a', 'b', 'c'],
      edges: [
        ['a', 'b'],
        ['b', 'c'],
      ],
    },
    {
      name: 'a diamond gives four edges',
      jobs: [job('build'), job('unit', ['build']), job('e2e', ['build']), job('deploy', ['unit', 'e2e'])],
      nodeIds: ['build', 'unit', 'e2e', 'deploy'],
      edges: [
        ['build', 'unit'],
        ['build', 'e2e'],
        ['unit', 'deploy'],
        ['e2e', 'deploy'],
      ],
    },
    {
      name: 'an unknown dependency is ignored',
      jobs: [job('a'), job('b', ['a', 'missing'])],
      nodeIds: ['a', 'b'],
      edges: [['a', 'b']],
    },
  ];

  it.each(cases)('$name', ({ jobs, nodeIds, edges }) => {
    const graph = buildGraph(jobs);

    expect(graph.nodes.map((n) => n.id)).toEqual(nodeIds);
    expect(graph.edges).toEqual(edges.map(([source, target]) => ({ source, target })));
  });

  it('copies label, status and duration onto nodes', () => {
    const graph = buildGraph([{ id: 'x', name: 'Build', status: 'failure', durationMs: 5, needs: [] }]);

    expect(graph.nodes).toEqual([{ id: 'x', label: 'Build', status: 'failure', durationMs: 5 }]);
  });
});
