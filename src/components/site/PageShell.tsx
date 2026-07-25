import type { ReactNode } from "react";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";

export function PageShell({
  children,
  transparentNav = false,
  hideFooter = false,
}: {
  children: ReactNode;
  transparentNav?: boolean;
  hideFooter?: boolean;
}) {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <a href="#main-content" className="skip-link">Skip to content</a>
      <Navbar transparent={transparentNav} />
      <main id="main-content">{children}</main>
      {!hideFooter && <Footer />}
    </div>
  );
}


export function PageHero({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  children?: ReactNode;
}) {
  return (
    <section className="relative pt-40 pb-24 px-6 md:px-12 border-b border-border">
      <div className="max-w-4xl mx-auto text-center">
        {eyebrow && (
          <p className="font-script text-signal text-xl mb-4">{eyebrow}</p>
        )}
        <h1 className="font-display text-6xl md:text-8xl leading-[0.95] tracking-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-8 text-muted-foreground text-base md:text-lg max-w-2xl mx-auto leading-relaxed">
            {subtitle}
          </p>
        )}
        {children && <div className="mt-10">{children}</div>}
      </div>
    </section>
  );
}
