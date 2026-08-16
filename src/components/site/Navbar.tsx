import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { LogoWordmark } from "@/components/brand/Logo";
import { ThemeToggle } from "@/components/site/ThemeToggle";
import { cn } from "@/lib/utils";


const links = [
  { to: "/how-it-works", label: "How it works" },
  { to: "/registry", label: "Registry" },
  { to: "/for-agents", label: "For agents" },
  { to: "/pay", label: "Pay" },
  { to: "/for-operators", label: "For operators" },
  { to: "/docs", label: "Docs" },
];

export function Navbar({ transparent = false }: { transparent?: boolean }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLElement | null>(null);
  const firstLinkRef = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Focus trap + ESC + body scroll lock while mobile menu is open
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Move focus into the panel
    const focusTimer = window.setTimeout(() => {
      firstLinkRef.current?.focus();
    }, 250);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      const focusables = panelRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
      // Return focus to the trigger
      buttonRef.current?.focus();
    };
  }, [open]);

  return (
    <>
      <header
        data-over-hero={transparent && !scrolled ? "true" : undefined}
        className={cn(
          "fixed top-0 left-0 right-0 z-50 transition-all duration-500 group/nav",
          transparent && !scrolled ? "bg-transparent" : "bg-background/60 backdrop-blur-xl border-b border-border/60",
        )}
      >
        <div className="flex items-center justify-between px-6 md:px-12 py-5">
          <Link to="/" className="focus:outline-none group-data-[over-hero=true]/nav:text-white" aria-label="GATEWAY — home">
            <LogoWordmark />
          </Link>

          <nav className="hidden lg:flex items-center gap-10" aria-label="Primary">
            {links.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                className="text-sm text-foreground/85 hover:text-foreground tracking-wide transition-colors group-data-[over-hero=true]/nav:text-white/85 group-data-[over-hero=true]/nav:hover:text-white"
                activeProps={{
                  className: "text-foreground font-medium group-data-[over-hero=true]/nav:text-white",
                  "aria-current": "page",
                }}
              >
                {l.label}
              </Link>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-3">
            <ThemeToggle />
            <Link
              to="/auth"
              className="text-sm text-foreground/85 hover:text-foreground transition group-data-[over-hero=true]/nav:text-white/85 group-data-[over-hero=true]/nav:hover:text-white"
            >
              Sign in
            </Link>
            <Link
              to="/dashboard"
              className="bg-foreground text-background px-5 py-2.5 rounded-full font-medium text-sm tracking-wide hover:bg-foreground/90 transition button-glow group-data-[over-hero=true]/nav:bg-white group-data-[over-hero=true]/nav:text-black group-data-[over-hero=true]/nav:hover:bg-white/90"
            >
              Launch dashboard
            </Link>
          </div>


          <button
            ref={buttonRef}
            className="lg:hidden relative z-[60] w-11 h-11 flex flex-col items-center justify-center gap-1.5"
            onClick={() => setOpen(!open)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-haspopup="dialog"
          >
            <span
              aria-hidden
              className={cn(
                "block w-6 h-[1.5px] bg-foreground transition-all duration-500 group-data-[over-hero=true]/nav:bg-white",
                open && "rotate-45 translate-y-[7px]"
              )}
              style={{ transitionTimingFunction: "cubic-bezier(0.22,1,0.36,1)" }}
            />
            <span
              aria-hidden
              className={cn(
                "block w-6 h-[1.5px] bg-foreground transition-all duration-300 group-data-[over-hero=true]/nav:bg-white",
                open && "opacity-0 scale-0"
              )}
            />
            <span
              aria-hidden
              className={cn(
                "block w-6 h-[1.5px] bg-foreground transition-all duration-500 group-data-[over-hero=true]/nav:bg-white",
                open && "-rotate-45 -translate-y-[7px]"

              )}
              style={{ transitionTimingFunction: "cubic-bezier(0.22,1,0.36,1)" }}
            />
          </button>

        </div>
      </header>

      {/* Mobile menu */}
      <div
        id="mobile-nav"
        className={cn(
          "lg:hidden fixed inset-0 z-40 transition-opacity duration-500",
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        )}
        aria-hidden={!open}
      >
        <div
          className="absolute inset-0 bg-background/70 backdrop-blur-md"
          onClick={() => setOpen(false)}
          aria-hidden
        />

        <aside
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label="Main menu"
          className={cn(
            "absolute right-0 top-0 h-full w-[85%] max-w-[340px] bg-background/95 backdrop-blur-xl border-l border-border transition-transform duration-500",
            open ? "translate-x-0" : "translate-x-full"
          )}
          style={{ transitionTimingFunction: "cubic-bezier(0.22,1,0.36,1)" }}
        >
          <nav aria-label="Mobile" className="pt-24 px-8 flex flex-col gap-6">
            {links.map((l, i) => (
              <Link
                key={l.to}
                to={l.to}
                ref={i === 0 ? firstLinkRef : undefined}
                onClick={() => setOpen(false)}
                tabIndex={open ? 0 : -1}
                className={cn(
                  "font-display text-3xl text-foreground transition-all duration-500",
                  open ? "opacity-100 translate-x-0" : "opacity-0 translate-x-6"
                )}
                activeProps={{ "aria-current": "page", className: "underline underline-offset-8 decoration-1" }}
                style={{ transitionDelay: `${150 + i * 75}ms` }}
              >
                {l.label}
              </Link>
            ))}
            <Link
              to="/dashboard"
              onClick={() => setOpen(false)}
              tabIndex={open ? 0 : -1}
              className={cn(
                "mt-6 bg-foreground text-background px-6 py-3.5 rounded-full text-sm font-medium text-center transition-all duration-500",
                open ? "opacity-100 translate-x-0" : "opacity-0 translate-x-6"
              )}
              style={{ transitionDelay: "450ms" }}
            >
              Launch dashboard
            </Link>
          </nav>
        </aside>
      </div>
    </>
  );
}
