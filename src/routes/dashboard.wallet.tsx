import { createFileRoute } from "@tanstack/react-router";
import { Wallet, ExternalLink, Copy, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/dashboard/wallet")({
  head: () => ({
    meta: [
      { title: "Wallet · GATEWAY" },
      { name: "description", content: "Your connected operator wallet, balances, and payout address." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: WalletPage,
});

const ADDRESS = "GATE7XYZABC123456789OPERATORXYZ...ALGO";

function WalletPage() {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(ADDRESS);
      toast.success("Address copied");
    } catch {
      toast.error("Clipboard blocked");
    }
  };

  return (
    <div className="p-8 md:p-12 max-w-4xl mx-auto space-y-10">
      <header>
        <p className="font-script text-signal text-lg">connected</p>
        <h1 className="font-display text-4xl mt-1">Wallet</h1>
        <p className="text-sm text-muted-foreground mt-2 max-w-xl">
          USDC earnings settle to this address on Algorand.
        </p>
      </header>

      <section className="rounded-2xl border border-border bg-card p-8">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-signal/10 text-signal flex items-center justify-center">
              <Wallet size={22} aria-hidden />
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Pera Wallet</div>
              <div className="font-display text-2xl mt-1">Operator wallet</div>
              <div className="text-xs text-signal flex items-center gap-1 mt-1">
                <ShieldCheck size={12} aria-hidden /> Verified
              </div>
            </div>
          </div>
          <button
            onClick={() => toast("Disconnect coming soon")}
            className="text-xs border border-border rounded-full px-3 py-1.5 hover:bg-accent transition"
          >
            Disconnect
          </button>
        </div>
        <div className="mt-6 flex items-center gap-2 p-3 rounded-xl border border-border bg-background/60 font-mono text-sm">
          <span className="truncate flex-1">{ADDRESS}</span>
          <button onClick={copy} className="p-1.5 hover:bg-accent rounded" aria-label="Copy address">
            <Copy size={14} aria-hidden />
          </button>
          <a href="#" className="p-1.5 hover:bg-accent rounded" aria-label="View on explorer">
            <ExternalLink size={14} aria-hidden />
          </a>
        </div>
      </section>

      <div className="grid md:grid-cols-3 gap-4">
        {[
          { l: "ALGO balance", v: "1,240.55" },
          { l: "USDC balance", v: "482.14" },
          { l: "Connected since", v: "Jul 2026" },
        ].map((s) => (
          <div key={s.l} className="rounded-2xl border border-border bg-card p-5">
            <div className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">{s.l}</div>
            <div className="font-display text-3xl mt-2">{s.v}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
