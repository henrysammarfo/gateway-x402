import { useEffect, useRef } from "react";
import { useRouter } from "@tanstack/react-router";

const store = new Map<string, number>();

/**
 * Persist scroll position of an arbitrary inner container across
 * back/forward navigation. Keyed by (pathname + id).
 *
 * Usage:
 *   const ref = useScrollPersistence<HTMLDivElement>("orders-table");
 *   <div ref={ref} className="overflow-y-auto">...</div>
 */
export function useScrollPersistence<T extends HTMLElement>(id: string) {
  const ref = useRef<T | null>(null);
  const router = useRouter();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const key = `${router.state.location.pathname}::${id}`;

    // Restore
    const saved = store.get(key);
    if (typeof saved === "number") {
      requestAnimationFrame(() => {
        el.scrollTop = saved;
      });
    }

    const onScroll = () => {
      store.set(key, el.scrollTop);
    };
    el.addEventListener("scroll", onScroll, { passive: true });

    // Save on unmount/navigation
    const unsub = router.subscribe("onBeforeNavigate", () => {
      store.set(key, el.scrollTop);
    });

    return () => {
      el.removeEventListener("scroll", onScroll);
      unsub();
      store.set(key, el.scrollTop);
    };
  }, [router, id]);

  return ref;
}
