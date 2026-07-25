import type { ReactNode } from "react";

/** Renders a JSON-LD script tag inline. Prefer route `head().scripts` when possible. */
export function JsonLd({ data }: { data: Record<string, unknown> | Array<Record<string, unknown>> }) {
  return (
    <script
      type="application/ld+json"
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export function breadcrumbLd(trail: Array<{ name: string; path: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: c.path,
    })),
  };
}

/** Convenience wrapper: `<Breadcrumbs trail={[{name,path}]} />` renders JSON-LD only. */
export function Breadcrumbs({ trail }: { trail: Array<{ name: string; path: string }> }): ReactNode {
  return <JsonLd data={breadcrumbLd(trail)} />;
}
