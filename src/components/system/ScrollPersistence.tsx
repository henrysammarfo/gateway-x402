import { useEffect } from "react";
import { useRouter } from "@tanstack/react-router";

/**
 * Auto-persists scroll position for any element that carries
 * `data-scroll-persist="<id>"`. No refs needed — just add the attribute.
 * Keyed by (pathname + id), restored on mount and route changes.
 */
const store = new Map<string, number>();

export function ScrollPersistence() {
  const router = useRouter();

  useEffect(() => {
    const seen = new WeakSet<Element>();

    const attach = (el: Element) => {
      if (seen.has(el)) return;
      seen.add(el);
      const id = (el as HTMLElement).dataset.scrollPersist;
      if (!id) return;
      const path = router.state.location.pathname;
      const key = `${path}::${id}`;
      const saved = store.get(key);
      if (typeof saved === "number") {
        requestAnimationFrame(() => {
          (el as HTMLElement).scrollTop = saved;
        });
      }
      const onScroll = () => {
        store.set(`${router.state.location.pathname}::${id}`, (el as HTMLElement).scrollTop);
      };
      el.addEventListener("scroll", onScroll, { passive: true });
    };

    const scan = () => {
      document.querySelectorAll<HTMLElement>("[data-scroll-persist]").forEach(attach);
    };

    scan();

    const mo = new MutationObserver(() => scan());
    mo.observe(document.body, { childList: true, subtree: true });

    const unsub = router.subscribe("onBeforeNavigate", () => {
      document.querySelectorAll<HTMLElement>("[data-scroll-persist]").forEach((el) => {
        const id = el.dataset.scrollPersist;
        if (!id) return;
        store.set(`${router.state.location.pathname}::${id}`, el.scrollTop);
      });
    });

    return () => {
      mo.disconnect();
      unsub();
    };
  }, [router]);

  return null;
}
