import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as apiClient from '@/lib/api-client';
import { Dashboard } from './Dashboard';

describe('Dashboard (mock mode)', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_USE_MOCKS', 'true');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it('renders the runs from the fixtures', async () => {
    render(<Dashboard />);

    expect(await screen.findByText('CI #101 main')).toBeInTheDocument();
    expect(screen.getByText('CI #102 feature/login')).toBeInTheDocument();
    expect(screen.getByText('CI #103 main')).toBeInTheDocument();
  });

  it('shows 5 pipeline nodes after clicking a run', async () => {
    const { container } = render(<Dashboard />);

    fireEvent.click(await screen.findByText('CI #101 main'));

    await waitFor(() => {
      expect(container.querySelectorAll('.react-flow__node')).toHaveLength(5);
    });
  });

  it('closes the selected graph and returns to the empty state', async () => {
    const { container } = render(<Dashboard />);

    fireEvent.click(await screen.findByText('CI #101 main'));
    await waitFor(() => expect(container.querySelectorAll('.react-flow__node')).toHaveLength(5));
    fireEvent.click(screen.getByRole('button', { name: 'Close graph' }));

    expect(container.querySelectorAll('.react-flow__node')).toHaveLength(0);
    expect(screen.getByText('Select a run to see its pipeline.')).toBeInTheDocument();
  });

  it('refreshes the selected graph every five seconds while the run is active', async () => {
    const getGraphSpy = vi.spyOn(apiClient, 'getGraph');
    render(<Dashboard />);
    const run = await screen.findByText('CI #103 main');
    vi.useFakeTimers();

    fireEvent.click(run);
    expect(getGraphSpy).toHaveBeenCalledTimes(1);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });

    expect(getGraphSpy).toHaveBeenCalledTimes(2);
  });

  it('does not refresh the graph for a completed run', async () => {
    const getGraphSpy = vi.spyOn(apiClient, 'getGraph');
    render(<Dashboard />);
    const run = await screen.findByText('CI #101 main');
    vi.useFakeTimers();

    fireEvent.click(run);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000);
    });

    expect(getGraphSpy).toHaveBeenCalledTimes(1);
  });
});
