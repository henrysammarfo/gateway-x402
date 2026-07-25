import { createFileRoute, Link } from "@tanstack/react-router";
import { PageShell } from "@/components/site/PageShell";
import { ArrowLeft } from "lucide-react";
import { journalPosts } from "@/content/journal";
import { absUrl, pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/blog/$slug")({
  head: ({ params }) => {
    const post = journalPosts.find((p) => p.slug === params.slug);
    const title = post?.title ?? params.slug.replace(/-/g, " ");
    const desc = post?.excerpt ?? "GATEWAY journal entry.";
    return {
      meta: pageMeta({
        title: `${title} · GATEWAY Journal`,
        description: desc,
        path: `/blog/${params.slug}`,
      }),
      links: [{ rel: "canonical", href: absUrl(`/blog/${params.slug}`) }],
      scripts: post
        ? [
            {
              type: "application/ld+json",
              children: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "BlogPosting",
                headline: post.title,
                datePublished: post.iso,
                dateModified: post.iso,
                description: post.excerpt,
                keywords: post.tags.join(", "),
                mainEntityOfPage: absUrl(`/blog/${post.slug}`),
                author: { "@type": "Person", name: "Henry Sam Marfo" },
                publisher: { "@type": "Organization", name: "GATEWAY" },
              }),
            },
          ]
        : [],
    };
  },
  component: BlogPost,
  notFoundComponent: () => (
    <PageShell>
      <div className="min-h-[50vh] flex items-center justify-center text-center px-6">
        <div>
          <p className="font-script text-signal">missing page</p>
          <h1 className="font-display text-4xl mt-2">Entry not found</h1>
          <Link to="/blog" className="mt-6 inline-flex text-sm text-muted-foreground hover:text-foreground">
            Back to journal
          </Link>
        </div>
      </div>
    </PageShell>
  ),
});

function BlogPost() {
  const { slug } = Route.useParams();
  const post = journalPosts.find((p) => p.slug === slug);

  if (!post) {
    return (
      <PageShell>
        <div className="min-h-[50vh] flex items-center justify-center text-center px-6">
          <div>
            <p className="font-script text-signal">missing page</p>
            <h1 className="font-display text-4xl mt-2">Entry not found</h1>
            <Link to="/blog" className="mt-6 inline-flex text-sm text-muted-foreground hover:text-foreground">
              Back to journal
            </Link>
          </div>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <section className="pt-32 pb-24 px-6">
        <div className="max-w-3xl mx-auto">
          <Link
            to="/blog"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-8"
          >
            <ArrowLeft size={14} /> Journal
          </Link>
          <p className="font-script text-signal text-lg">Henry Sam Marfo</p>
          <h1 className="font-display text-5xl md:text-6xl mt-2 leading-[1.05]">{post.title}</h1>
          <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground mt-4">
            {post.date} · {post.tags.join(" · ")}
          </p>
          <div className="mt-10 space-y-6 text-muted-foreground leading-relaxed text-lg">
            {post.body.map((para, i) => (
              <p
                key={i}
                className={
                  i === 0
                    ? "first-letter:font-display first-letter:text-6xl first-letter:mr-2 first-letter:float-left first-letter:leading-none first-letter:text-foreground"
                    : undefined
                }
              >
                {para}
              </p>
            ))}
          </div>
        </div>
      </section>
    </PageShell>
  );
}
