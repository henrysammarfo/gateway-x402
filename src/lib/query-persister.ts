import { createSyncStoragePersister } from "@tanstack/query-sync-storage-persister";
import type { Persister } from "@tanstack/react-query-persist-client";

/**
 * Browser-only persister. On the server we return a no-op so
 * PersistQueryClientProvider can render without touching localStorage.
 */
export function getQueryPersister(): Persister {
  if (typeof window === "undefined") {
    return {
      persistClient: async () => {},
      restoreClient: async () => undefined,
      removeClient: async () => {},
    };
  }
  return createSyncStoragePersister({
    storage: window.localStorage,
    key: "gateway-query-cache-v1",
    throttleTime: 1000,
  });
}

export const QUERY_CACHE_BUSTER = "gateway-v2-zeus";
