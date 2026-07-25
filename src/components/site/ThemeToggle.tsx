import { useEffect, useState, useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

type Theme = "dark" | "light";
const STORAGE_KEY = "gateway-theme";
const EVENT = "gateway-theme-change";

function readTheme(): Theme {
  if (typeof document === "undefined") return "dark";
  if (document.documentElement.classList.contains("light")) return "light";
  return "dark";
}

function subscribe(cb: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

function applyTheme(t: Theme) {
  const html = document.documentElement;
  html.classList.remove("dark", "light");
  html.classList.add(t);
  html.style.colorScheme = t;
  try {
    localStorage.setItem(STORAGE_KEY, t);
  } catch {}
  window.dispatchEvent(new CustomEvent(EVENT));
}

export function useTheme(): [Theme, (t: Theme) => void] {
  // Hydration-safe: SSR returns "dark" (matches ScriptOnce default).
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const theme = useSyncExternalStore(
    subscribe,
    () => readTheme(),
    () => "dark" as Theme,
  );
  return [mounted ? theme : "dark", applyTheme];
}

export function ThemeToggle({ className }: { className?: string }) {
  const [theme, setTheme] = useTheme();
  const next: Theme = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={`Switch to ${next} mode`}
      aria-pressed={theme === "light"}
      title={`Switch to ${next} mode`}
      className={cn(
        "inline-flex items-center justify-center h-9 w-9 rounded-full border border-border text-foreground/85 hover:text-foreground hover:bg-accent transition group-data-[over-hero=true]/nav:border-white/40 group-data-[over-hero=true]/nav:text-white/90 group-data-[over-hero=true]/nav:hover:bg-white/10",
        className,
      )}
    >
      {theme === "dark" ? <Sun size={15} strokeWidth={1.6} /> : <Moon size={15} strokeWidth={1.6} />}
    </button>
  );
}
