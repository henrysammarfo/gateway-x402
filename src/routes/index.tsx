import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/site/Navbar";
import { Hero } from "@/components/site/Hero";
import { ParallaxQuote } from "@/components/site/ParallaxQuote";
import { BelowFold } from "@/components/site/BelowFold";
import { Footer } from "@/components/site/Footer";
import { DEFAULT_DESCRIPTION, DEFAULT_TITLE, absUrl, pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/")({
  component: Home,
  head: () => ({
    meta: pageMeta({
      title: DEFAULT_TITLE,
      description: DEFAULT_DESCRIPTION,
      path: "/",
    }),
    links: [{ rel: "canonical", href: absUrl("/") }],
  }),
});

function Home() {
  return (
    <div className="bg-background text-foreground">
      <a href="#main-content" className="skip-link">Skip to content</a>
      <Navbar transparent />
      <main id="main-content">
        <Hero />
        <ParallaxQuote />
        <BelowFold />
      </main>
      <Footer />
    </div>
  );
}
