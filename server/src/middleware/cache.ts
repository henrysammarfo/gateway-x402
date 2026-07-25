type Entry<T> = { at: number; value: T };

const store = new Map<string, Entry<unknown>>();
/** In-flight singleflight — stampede protection under UI poll + cron. */
const pending = new Map<string, Promise<unknown>>();

/** Short TTL cache for free read endpoints (stats/gravity/registry) — cuts cold DB load. */
export async function cached<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T> {
  const hit = store.get(key) as Entry<T> | undefined;
  const now = Date.now();
  if (hit && now - hit.at < ttlMs) return hit.value;

  const inflight = pending.get(key) as Promise<T> | undefined;
  if (inflight) return inflight;

  const work = (async () => {
    try {
      const value = await fn();
      store.set(key, { at: Date.now(), value });
      return value;
    } finally {
      pending.delete(key);
    }
  })();

  pending.set(key, work);
  return work;
}

export function cacheBust(prefix?: string) {
  if (!prefix) {
    store.clear();
    pending.clear();
    return;
  }
  for (const k of store.keys()) {
    if (k.startsWith(prefix)) store.delete(k);
  }
  for (const k of pending.keys()) {
    if (k.startsWith(prefix)) pending.delete(k);
  }
}
