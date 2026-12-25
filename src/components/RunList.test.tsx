import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { RunSummary } from '@/lib/api-client';
import { RunList } from './RunList';

const runs: RunSummary[] = [
  { id: '101', name: 'CI main', status: 'success', createdAt: '2026-10-27T12:00:00Z' },
  { id: '102', name: 'CI feature', status: 'in_progress', createdAt: '2026-10-29T11:59:00Z' },
];

afterEach(() => {
  vi.useRealTimers();
});

describe('RunList', () => {
  it('renders runs with status badges and relative timestamps', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-29T12:00:00Z'));
    render(
      <RunList
        runs={runs}
        repo="octo/demo"
        selectedId={null}
        onSelect={vi.fn()}
        onLoad={vi.fn()}
      />,
    );

    expect(screen.getByText('CI main')).toBeInTheDocument();
    expect(screen.getByText('Success')).toBeInTheDocument();
    expect(screen.getByText('2 days ago')).toBeInTheDocument();
    expect(screen.getByText('In progress')).toBeInTheDocument();
  });

  it('calls onSelect with the selected run id', () => {
    const onSelect = vi.fn();
    render(
      <RunList
        runs={runs}
        repo="octo/demo"
        selectedId={null}
        onSelect={onSelect}
        onLoad={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /CI main/i }));

    expect(onSelect).toHaveBeenCalledWith('101');
  });

  it('loads the trimmed repository value', () => {
    const onLoad = vi.fn();
    render(
      <RunList
        runs={runs}
        repo="octo/demo"
        selectedId={null}
        onSelect={vi.fn()}
        onLoad={onLoad}
      />,
    );

    fireEvent.change(screen.getByRole('textbox', { name: 'Repository' }), {
      target: { value: '  owner/project  ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Load' }));

    expect(onLoad).toHaveBeenCalledWith('owner/project');
  });
});
