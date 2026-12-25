import { afterEach, describe, expect, it, vi } from 'vitest';
import { createCache } from './cache';

describe('createCache', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('returns values until their TTL expires, then removes them', () => {
    let now = 1000;
    const cache = createCache<string>({ ttlSeconds: 2, now: () => now });

    cache.set('key', 'value');
    expect(cache.get('key')).toBe('value');

    now = 2999;
    expect(cache.get('key')).toBe('value');

    now = 3000;
    expect(cache.get('key')).toBeUndefined();
    expect(cache.get('key')).toBeUndefined();
  });

  it('reads the TTL from CACHE_TTL_SECONDS and accepts an injected clock', () => {
    let now = 500;
    vi.stubEnv('CACHE_TTL_SECONDS', '3');
    const cache = createCache<number>({ now: () => now });

    cache.set('count', 1);
    now = 3499;
    expect(cache.get('count')).toBe(1);
    now = 3500;
    expect(cache.get('count')).toBeUndefined();
  });

  it('uses the default TTL when the environment value is invalid', () => {
    let now = 0;
    vi.stubEnv('CACHE_TTL_SECONDS', 'not-a-number');
    const cache = createCache<string>({ now: () => now });

    cache.set('key', 'value');
    now = 60_000;
    expect(cache.get('key')).toBeUndefined();
  });
});
