const DEFAULT_TTL_SECONDS = 60;

export interface CacheOptions {
  ttlSeconds?: number;
  now?: () => number;
}

interface CacheEntry<Value> {
  value: Value;
  expiresAt: number;
}

export interface Cache<Value> {
  get(key: string): Value | undefined;
  set(key: string, value: Value): void;
}

export function createCache<Value>(options: CacheOptions = {}): Cache<Value> {
  const configuredTtl = options.ttlSeconds ?? Number(process.env.CACHE_TTL_SECONDS ?? DEFAULT_TTL_SECONDS);
  const ttlSeconds = Number.isFinite(configuredTtl) && configuredTtl >= 0
    ? configuredTtl
    : DEFAULT_TTL_SECONDS;
  const now = options.now ?? Date.now;
  const entries = new Map<string, CacheEntry<Value>>();

  return {
    get(key) {
      const entry = entries.get(key);
      if (!entry) return undefined;
      if (now() >= entry.expiresAt) {
        entries.delete(key);
        return undefined;
      }
      return entry.value;
    },
    set(key, value) {
      entries.set(key, { value, expiresAt: now() + ttlSeconds * 1000 });
    },
  };
}
