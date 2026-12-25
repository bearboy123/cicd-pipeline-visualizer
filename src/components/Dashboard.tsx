'use client';

import { useEffect, useState } from 'react';
import { getGraph, getRuns, type GraphData, type RunSummary } from '@/lib/api-client';
import { useInterval } from '@/hooks/useInterval';
import { BookingPanel } from './BookingPanel';
import { PipelineGraph } from './PipelineGraph';
import { RunList } from './RunList';

const DEFAULT_REPO = 'octo/demo';

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Unknown error';
}

export function Dashboard() {
  const [repo, setRepo] = useState(DEFAULT_REPO);
  const [loadVersion, setLoadVersion] = useState(0);
  const [runs, setRuns] = useState<RunSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [graph, setGraph] = useState<GraphData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getRuns(repo)
      .then((data) => {
        if (!cancelled) setRuns(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(errorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, [repo, loadVersion]);

  function handleLoad(nextRepo: string) {
    setRepo(nextRepo);
    setLoadVersion((version) => version + 1);
    setRuns([]);
    setSelectedId(null);
    setGraph(null);
    setError(null);
  }

  async function handleSelect(runId: string) {
    setSelectedId(runId);
    setError(null);
    try {
      setGraph(await getGraph(repo, runId));
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  function handleCloseGraph() {
    setSelectedId(null);
    setGraph(null);
    setError(null);
  }

  const selectedRun = runs.find((run) => run.id === selectedId);
  const refreshDelay = selectedRun?.status === 'in_progress' || selectedRun?.status === 'queued'
    ? 5000
    : null;

  useInterval(() => {
    if (!selectedId) return;
    void Promise.all([getRuns(repo), getGraph(repo, selectedId)])
      .then(([nextRuns, nextGraph]) => {
        setRuns(nextRuns);
        setGraph(nextGraph);
        setError(null);
      })
      .catch((err: unknown) => setError(errorMessage(err)));
  }, refreshDelay);

  return (
    <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
      <aside style={{ width: 280 }}>
        <h2>Runs</h2>
        <RunList
          runs={runs}
          repo={repo}
          selectedId={selectedId}
          onSelect={handleSelect}
          onLoad={handleLoad}
        />
      </aside>
      <section style={{ flex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2>Pipeline</h2>
          {selectedId && (
            <button type="button" onClick={handleCloseGraph} aria-label="Close graph">
              Close graph
            </button>
          )}
        </div>
        {error && <p role="alert">{error}</p>}
        <PipelineGraph graph={graph} />
        <BookingPanel />
      </section>
    </div>
  );
}
