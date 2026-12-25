import { render, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import graphFixture from '@/mocks/graph.json';
import { PipelineGraph } from './PipelineGraph';
import type { GraphData } from '@/lib/api-client';

describe('PipelineGraph', () => {
  it('renders all graph nodes with status classes', async () => {
    const graph = { ...graphFixture, runId: '101' } as GraphData;
    const { container } = render(<PipelineGraph graph={graph} />);

    await waitFor(() => {
      expect(container.querySelectorAll('.react-flow__node')).toHaveLength(5);
    });
    expect(container.querySelector('.pipeline-node--failure')).toBeInTheDocument();
    expect(container.querySelector('.pipeline-node--success')).toBeInTheDocument();
  });
});
