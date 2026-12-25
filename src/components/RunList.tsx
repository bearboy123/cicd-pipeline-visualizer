'use client';

import { useState } from 'react';
import type { RunSummary } from '@/lib/api-client';

interface RunListProps {
  runs: RunSummary[];
  repo: string;
  selectedId: string | null;
  onSelect: (runId: string) => void;
  onLoad: (repo: string) => void;
}

const STATUS_COLORS: Record<RunSummary['status'], { background: string; foreground: string }> = {
  success: { background: '#dcfce7', foreground: '#166534' },
  failure: { background: '#fee2e2', foreground: '#991b1b' },
  in_progress: { background: '#fef3c7', foreground: '#92400e' },
  queued: { background: '#e5e7eb', foreground: '#374151' },
  skipped: { background: '#e0e7ff', foreground: '#3730a3' },
};

function formatStatus(status: RunSummary['status']): string {
  return status.replace('_', ' ').replace(/^\w/, (letter) => letter.toUpperCase());
}

function relativeTime(createdAt: string): string {
  const timestamp = Date.parse(createdAt);
  if (!Number.isFinite(timestamp)) return 'Unknown time';

  const seconds = Math.round((timestamp - Date.now()) / 1000);
  const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
    ['year', 31_536_000],
    ['month', 2_592_000],
    ['week', 604_800],
    ['day', 86_400],
    ['hour', 3_600],
    ['minute', 60],
  ];
  const formatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) {
      return formatter.format(Math.round(seconds / size), unit);
    }
  }
  return formatter.format(seconds, 'second');
}

export function RunList({ runs, repo, selectedId, onSelect, onLoad }: RunListProps) {
  const [repository, setRepository] = useState(repo);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedRepo = repository.trim();
    if (trimmedRepo) onLoad(trimmedRepo);
  }

  return (
    <div>
      <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <label htmlFor="repository-input" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0, 0, 0, 0)' }}>
          Repository
        </label>
        <input
          id="repository-input"
          value={repository}
          onChange={(event) => setRepository(event.target.value)}
          placeholder="owner/repository"
          style={{ minWidth: 0, flex: 1, padding: 8 }}
        />
        <button type="submit" disabled={!repository.trim()}>
          Load
        </button>
      </form>
      {runs.length === 0 ? (
        <p>No runs yet.</p>
      ) : (
        <ul aria-label="Workflow runs" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {runs.map((run) => (
            <li key={run.id} style={{ marginBottom: 8 }}>
              <button
                type="button"
                aria-pressed={run.id === selectedId}
                onClick={() => onSelect(run.id)}
                style={{ width: '100%', textAlign: 'left', padding: 8, display: 'grid', gap: 6 }}
              >
                <strong>{run.name}</strong>
                <span
                  style={{
                    justifySelf: 'start',
                    padding: '2px 6px',
                    borderRadius: 3,
                    fontSize: 12,
                    fontWeight: 600,
                    background: STATUS_COLORS[run.status].background,
                    color: STATUS_COLORS[run.status].foreground,
                  }}
                >
                  {formatStatus(run.status)}
                </span>
                <time dateTime={run.createdAt} style={{ fontSize: 12, color: '#555' }}>
                  {relativeTime(run.createdAt)}
                </time>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
