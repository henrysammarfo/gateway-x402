import type { AnyRouter } from "@tanstack/react-router";
import { toast } from "sonner";

type PrefetchArgs = Parameters<AnyRouter["preloadRoute"]>[0];

const inflight = new Map<string, number>();
const pending = new Map<string, ReturnType<typeof setTimeout>>();
const failed = new Map<string, number>();
const MIN_INTERVAL = 400; // throttle window per key
const DEBOUNCE_MS = 120;
const MAX_CONCURRENT = 4;
const FAIL_COOLDOWN = 4000;
let activeCount = 0;
const queue: Array<() => void> = [];

function keyOf(args: PrefetchArgs): string {
  try {
    return JSON.stringify({ to: (args as any).to, params: (args as any).params, search: (args as any).search });
  } catch {
    return String((args as any).to ?? "?");
  }
}

function drain() {
  while (activeCount < MAX_CONCURRENT && queue.length > 0) {
    const run = queue.shift()!;
    run();
  }
}

function humanLabel(args: PrefetchArgs): string {
  const to = (args as any).to as string | undefined;
  const params = (args as any).params as Record<string, unknown> | undefined;
  if (!to) return "route";
  if (!params) return to;
  return Object.entries(params).reduce(
    (acc, [k, v]) => acc.replace(`$${k}`, String(v)),
    to
  );
}

function notifyFailure(args: PrefetchArgs, err: unknown, retry: () => void) {
  const key = keyOf(args);
  const now = Date.now();
  const lastFail = failed.get(key) ?? 0;
  if (now - lastFail < FAIL_COOLDOWN) return;
  failed.set(key, now);
  const label = humanLabel(args);
  const message = err instanceof Error ? err.message : "Prefetch failed";
  // eslint-disable-next-line no-console
  console.warn("[prefetch] failed", { key, label, error: err });
  toast.error(`Couldn't preload ${label}`, {
    description: message,
    action: {
      label: "Retry",
      onClick: () => {
        failed.delete(key);
        inflight.delete(key);
        retry();
      },
    },
  });
}

/**
 * Throttled + debounced route prefetch. Coalesces duplicate calls per key,
 * enforces a min interval between actual preloads for the same key, and
 * caps concurrent in-flight preloads to avoid flooding the network. Surfaces
 * failures via a toast with a Retry action.
 */
export function prefetchRoute(router: AnyRouter, args: PrefetchArgs): Promise<void> {
  const key = keyOf(args);
  const now = Date.now();
  const last = inflight.get(key) ?? 0;
  if (now - last < MIN_INTERVAL) return Promise.resolve();

  const existing = pending.get(key);
  if (existing) clearTimeout(existing);

  return new Promise<void>((resolve) => {
    const t = setTimeout(() => {
      pending.delete(key);
      inflight.set(key, Date.now());
      const run = () => {
        activeCount++;
        router
          .preloadRoute(args as any)
          .then(() => {
            failed.delete(key);
          })
          .catch((err) => {
            notifyFailure(args, err, () => {
              void prefetchRoute(router, args);
            });
          })
          .finally(() => {
            activeCount--;
            drain();
            resolve();
          });
      };
      if (activeCount >= MAX_CONCURRENT) queue.push(run);
      else run();
    }, DEBOUNCE_MS);

    pending.set(key, t);
  });
}
