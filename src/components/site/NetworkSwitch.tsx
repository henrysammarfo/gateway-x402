import { useEffect, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  getNetworkCatalog,
  getSelectedNetwork,
  readNetworkId,
  refreshNetworkCatalog,
  setNetworkId,
  subscribeNetwork,
  type GatewayNetworkId,
} from "@/lib/network";

export function useGatewayNetwork() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    void refreshNetworkCatalog();
  }, []);
  const id = useSyncExternalStore(subscribeNetwork, readNetworkId, () => "algorand-testnet" as const);
  const selected = useSyncExternalStore(
    subscribeNetwork,
    () => getSelectedNetwork(),
    () => getSelectedNetwork(),
  );
  const catalog = useSyncExternalStore(
    subscribeNetwork,
    () => getNetworkCatalog(),
    () => getNetworkCatalog(),
  );
  return {
    mounted,
    id: mounted ? id : ("algorand-testnet" as GatewayNetworkId),
    selected,
    catalog,
    setNetwork: (next: GatewayNetworkId) => {
      const ok = setNetworkId(next);
      if (!ok) {
        toast.message("Mainnet not unlocked yet", {
          description: "Need dual-accept API or GATEWAY_MAINNET_API_URL. Testnet still earns practice volume.",
        });
        return;
      }
      toast.success(next === "algorand-mainnet" ? "Switched to Mainnet" : "Switched to Testnet");
      // soft reload data consumers
      if (typeof window !== "undefined") window.dispatchEvent(new Event("gateway-network-change"));
    },
  };
}

export function NetworkSwitch({ className }: { className?: string }) {
  const { mounted, selected, catalog, setNetwork } = useGatewayNetwork();
  if (!mounted) {
    return (
      <div
        className={cn(
          "h-9 min-w-[7.5rem] rounded-full border border-border bg-background/60",
          className,
        )}
        aria-hidden
      />
    );
  }

  return (
    <div
      role="group"
      aria-label="Algorand network"
      className={cn(
        "inline-flex items-center rounded-full border border-border p-0.5 text-xs bg-background/80",
        className,
      )}
    >
      {catalog.map((n) => {
        const active = selected.id === n.id;
        const disabled = !n.live || !n.api_url;
        return (
          <button
            key={n.id}
            type="button"
            disabled={disabled && !active}
            onClick={() => setNetwork(n.id)}
            title={
              disabled
                ? `${n.label} — not live yet (set GATEWAY_MAINNET_API_URL when ready)`
                : `Use ${n.label}`
            }
            className={cn(
              "px-2.5 py-1.5 rounded-full transition capitalize",
              active
                ? "bg-foreground text-background font-medium"
                : disabled
                  ? "text-muted-foreground/50 cursor-not-allowed"
                  : "text-muted-foreground hover:text-foreground",
            )}
          >
            {n.short}
            {disabled && !active ? " · soon" : ""}
          </button>
        );
      })}
    </div>
  );
}
