import { useEffect, useRef, useState } from "react";
import { useRouter } from "@tanstack/react-router";

/**
 * Global top progress bar that reflects TanStack Router transition state.
 * Persists across chained redirects: only finishes when the router is truly
 * idle (no pending matches) after a settle tick. Respects prefers-reduced-motion.
 */
export function RouteProgressBar() {
  const router = useRouter();
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const trickle = useRef<number | null>(null);
  const settle = useRef<number | null>(null);
  const hide = useRef<number | null>(null);
  const reset = useRef<number | null>(null);
  const active = useRef(false);

  useEffect(() => {
    const clearTrickle = () => {
      if (trickle.current) {
        window.clearInterval(trickle.current);
        trickle.current = null;
      }
    };
    const clearSettle = () => {
      if (settle.current) {
        window.clearTimeout(settle.current);
        settle.current = null;
      }
    };
    const clearHide = () => {
      if (hide.current) window.clearTimeout(hide.current);
      if (reset.current) window.clearTimeout(reset.current);
      hide.current = null;
      reset.current = null;
    };

    const start = () => {
      clearSettle();
      clearHide();
      if (active.current) return; // already running — keep progress across redirects
      active.current = true;
      setVisible(true);
      setProgress((p) => (p > 0 && p < 85 ? p : 8));
      clearTrickle();
      trickle.current = window.setInterval(() => {
        setProgress((p) => (p < 90 ? p + Math.max(0.4, (92 - p) / 20) : p));
      }, 160);
    };

    const tryFinish = () => {
      clearSettle();
      // Wait a tick — if a redirect kicks off another load, onBeforeLoad
      // will re-enter start() and we'll bail out.
      settle.current = window.setTimeout(() => {
        const status = router.state.status;
        const pending = router.state.isLoading || status === "pending";
        if (pending) return; // another navigation in flight
        clearTrickle();
        active.current = false;
        setProgress(100);
        clearHide();
        hide.current = window.setTimeout(() => setVisible(false), 220);
        reset.current = window.setTimeout(() => setProgress(0), 500);
      }, 60);
    };

    const offStart = router.subscribe("onBeforeLoad", start);
    const offEnd = router.subscribe("onResolved", tryFinish);

    return () => {
      offStart();
      offEnd();
      clearTrickle();
      clearSettle();
      clearHide();
      active.current = false;
    };
  }, [router]);

  return (
    <div
      aria-hidden={!visible}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress)}
      aria-label="Loading route"
      className="fixed top-0 left-0 right-0 z-[100] h-0.5 pointer-events-none"
      style={{ opacity: visible ? 1 : 0, transition: "opacity 200ms ease-out" }}
    >
      <div
        className="h-full bg-signal shadow-[0_0_8px_var(--color-signal)] motion-reduce:shadow-none"
        style={{
          width: `${progress}%`,
          transition: "width 180ms ease-out",
        }}
      />
    </div>
  );
}
