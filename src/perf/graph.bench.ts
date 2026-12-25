import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { bench, describe } from 'vitest';
import { PipelineGraph } from '@/components/PipelineGraph';
import type { GraphData } from '@/lib/api-client';
import { buildGraph } from '@/lib/graph';
import { generateGraph } from './generateGraph';

const NODE_COUNT = 2000;
const jobs = generateGraph(NODE_COUNT);
const graph = buildGraph(jobs);
const graphData: GraphData = {
  runId: 'performance-benchmark',
  nodes: graph.nodes.map((node, index) => ({ ...node, x: index * 190, y: 0 })),
  edges: graph.edges,
};

describe('2,000-node graph performance', () => {
  bench('builds a 2,000-node DAG', () => {
    buildGraph(jobs);
  });

  bench('lays out and renders 2,000 React Flow nodes', () => {
    const { container } = render(createElement(PipelineGraph, { graph: graphData }));
    const renderedCount = container.querySelectorAll('.react-flow__node').length;
    cleanup();
    if (renderedCount !== NODE_COUNT) {
      throw new Error(`Expected ${NODE_COUNT} rendered nodes, got ${renderedCount}.`);
    }
  }, { time: 1, iterations: 1, warmupTime: 0, warmupIterations: 0 });
});
