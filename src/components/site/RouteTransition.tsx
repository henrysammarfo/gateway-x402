import { useRouterState } from "@tanstack/react-router";
import { type ReactNode } from "react";

/**
 * Subtle fade + rise transition on route change. Keyed by pathname
 * so it re-runs the CSS animation on navigation. GPU-only (opacity +
 * translate) so it doesn't hurt performance.
 */
export function RouteTransition({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <div key={pathname} className="route-transition">
      {children}
    </div>
  );
}
