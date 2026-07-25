import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Live polling for GATEWAY free surfaces — keeps UI freshest without stale mock data.
 * Default 4s interval; pauses when tab hidden.
 */
export function useLivePoll<T>(
  loader: () => Promise<T>,
  opts?: { intervalMs?: number; enabled?: boolean },
): {
  data: T | null;
  error: string | null;
  loading: boolean;
  updatedAt: number | null;
  refresh: () => void;
} {
  const intervalMs = opts?.intervalMs ?? 4000;
  const enabled = opts?.enabled !== false;
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;
  const tick = useRef(0);

  const run = useCallback(async () => {
    const id = ++tick.current;
    try {
      const next = await loaderRef.current();
      if (id !== tick.current) return;
      setData(next);
      setError(null);
      setUpdatedAt(Date.now());
    } catch (e) {
      if (id !== tick.current) return;
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      if (id === tick.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let timer: ReturnType<typeof setInterval> | undefined;

    const loop = () => {
      if (cancelled) return;
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      void run();
    };

    void run();
    timer = setInterval(loop, intervalMs);

    const onVis = () => {
      if (document.visibilityState === "visible") void run();
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      cancelled = true;
      if (timer) clearInterval(timer);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [enabled, intervalMs, run]);

  return { data, error, loading, updatedAt, refresh: () => void run() };
}
