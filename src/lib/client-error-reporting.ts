/** Report client errors to console (and optional future sink). */

export function reportClientError(error: unknown, context: Record<string, unknown> = {}) {
  console.error("[GATEWAY]", error, context);
}
