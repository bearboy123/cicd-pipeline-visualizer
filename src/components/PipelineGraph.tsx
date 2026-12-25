'use client';

import '@xyflow/react/dist/style.css';
import dagre from '@dagrejs/dagre';
import { Background, Controls, ReactFlow, type Edge, type Node, type NodeProps } from '@xyflow/react';
import { memo } from 'react';
import type { GraphData, RunStatus } from '@/lib/api-client';

interface PipelineNodeData extends Record<string, unknown> {
  label: string;
  status: RunStatus;
  durationMs: number;
}

type PipelineFlowNode = Node<PipelineNodeData, 'pipelineJob'>;

interface PipelineGraphProps {
  graph: GraphData | null;
}

const NODE_WIDTH = 190;
const NODE_HEIGHT = 72;

const PipelineJobNode = memo(function PipelineJobNode({ data }: NodeProps<PipelineFlowNode>) {
  return (
    <div className={`pipeline-job-node pipeline-node--${data.status}`}>
      <strong>{data.label}</strong>
      <span>{data.status.replace('_', ' ')}</span>
      <small>{Math.round(data.durationMs / 1000)}s</small>
    </div>
  );
});

const NODE_TYPES = { pipelineJob: PipelineJobNode };

function layoutNodes(graph: GraphData): PipelineFlowNode[] {
  const layout = new dagre.graphlib.Graph();
  layout.setDefaultEdgeLabel(() => ({}));
  layout.setGraph({ rankdir: 'LR', ranksep: 80, nodesep: 42 });

  for (const node of graph.nodes) {
    layout.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  }
  for (const edge of graph.edges) {
    layout.setEdge(edge.source, edge.target);
  }
  dagre.layout(layout);

  return graph.nodes.map((node) => {
    const position = layout.node(node.id) as { x: number; y: number };
    return {
      id: node.id,
      type: 'pipelineJob',
      position: { x: position.x - NODE_WIDTH / 2, y: position.y - NODE_HEIGHT / 2 },
      data: { label: node.label, status: node.status, durationMs: node.durationMs },
    };
  });
}

export function PipelineGraph({ graph }: PipelineGraphProps) {
  if (!graph) {
    return <p>Select a run to see its pipeline.</p>;
  }

  const nodes = layoutNodes(graph);

  const edges: Edge[] = graph.edges.map((edge) => ({
    id: `${edge.source}-${edge.target}`,
    source: edge.source,
    target: edge.target,
  }));

  return (
    <div style={{ width: '100%', height: 420 }}>
      <ReactFlow nodes={nodes} edges={edges} nodeTypes={NODE_TYPES} fitView>
        <Background />
        <Controls />
      </ReactFlow>
    </div>
  );
}
