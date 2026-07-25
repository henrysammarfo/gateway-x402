export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      role="status"
      aria-label="Loading"
      className={`animate-pulse rounded-md bg-foreground/[0.06] ${className}`}
    />
  );
}

export function PageSkeleton({ label = "Loading" }: { label?: string }) {
  return (
    <div className="p-8 md:p-12 max-w-7xl mx-auto space-y-8" aria-busy="true">
      <div className="space-y-3">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-10 w-72" />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 w-full" />
        ))}
      </div>
      <Skeleton className="h-64 w-full" />
      <span className="sr-only">{label}…</span>
    </div>
  );
}
