import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useInterval } from './useInterval';

afterEach(() => {
  vi.useRealTimers();
});

describe('useInterval', () => {
  it('calls the latest callback at the configured delay', () => {
    vi.useFakeTimers();
    const firstCallback = vi.fn();
    const nextCallback = vi.fn();
    const { rerender } = renderHook(
      ({ callback }: { callback: () => void }) => useInterval(callback, 1000),
      { initialProps: { callback: firstCallback } },
    );

    act(() => vi.advanceTimersByTime(1000));
    rerender({ callback: nextCallback });
    act(() => vi.advanceTimersByTime(2000));

    expect(firstCallback).toHaveBeenCalledTimes(1);
    expect(nextCallback).toHaveBeenCalledTimes(2);
  });

  it('does not schedule an interval when delay is null', () => {
    vi.useFakeTimers();
    const callback = vi.fn();
    renderHook(() => useInterval(callback, null));

    act(() => vi.advanceTimersByTime(5000));

    expect(callback).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('clears the interval on unmount', () => {
    vi.useFakeTimers();
    const callback = vi.fn();
    const { unmount } = renderHook(() => useInterval(callback, 1000));

    unmount();
    act(() => vi.advanceTimersByTime(3000));

    expect(callback).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });
});
