import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  KeyRound, Plus, Copy, RefreshCw, Trash2, Eye, EyeOff, Search, Shield,
  Activity, CircleCheck, AlertTriangle,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/dashboard/api-keys")({
  head: () => ({
    meta: [
      { title: "API keys · GATEWAY" },
      { name: "description", content: "Generate, rotate, and revoke API keys for GATEWAY agents." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ApiKeysPage,
});

type Scope = "read" | "write" | "admin";
type ApiKey = {
  id: string;
  name: string;
  key: string;
  prefix: string;
  scopes: Scope[];
  env: "live" | "test";
  created: string;
  lastUsed: string;
  requests: number;
};

const initial: ApiKey[] = [
  { id: "k1", name: "Production agent", key: "gk_live_a4Bx9K2nQ7pLmR3sT8vWxYzA1bC2dE3f", prefix: "gk_live_a4Bx", scopes: ["read", "write"], env: "live", created: "Jul 15, 2026", lastUsed: "2m ago", requests: 128_442 },
  { id: "k2", name: "Local dev", key: "gk_test_z71Em0aLp8qRnS4tU9vXwYzB2cD3eF4g", prefix: "gk_test_z71E", scopes: ["read"], env: "test", created: "Jul 12, 2026", lastUsed: "1h ago", requests: 3_812 },
  { id: "k3", name: "Analytics reader", key: "gk_live_h5Jm7K3nQ9pLmR4sT2vWxYzA1bC5dE6f", prefix: "gk_live_h5Jm", scopes: ["read"], env: "live", created: "Jun 30, 2026", lastUsed: "6h ago", requests: 42_180 },
];

type Confirm =
  | { kind: "rotate"; id: string; name: string }
  | { kind: "revoke"; id: string; name: string; env: "live" | "test" }
  | null;

function ApiKeysPage() {
  const [keys, setKeys] = useState<ApiKey[]>(initial);
  const [reveal, setReveal] = useState<Record<string, boolean>>({});
  const [query, setQuery] = useState("");
  const [envFilter, setEnvFilter] = useState<"all" | "live" | "test">("all");
  const [name, setName] = useState("");
  const [env, setEnv] = useState<"live" | "test">("live");
  const [scopes, setScopes] = useState<Scope[]>(["read"]);
  const [generating, setGenerating] = useState(false);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [working, setWorking] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ name?: string; scopes?: string; form?: string }>({});

  const filtered = useMemo(
    () =>
      keys.filter((k) => {
        if (envFilter !== "all" && k.env !== envFilter) return false;
        if (query && !k.name.toLowerCase().includes(query.toLowerCase())) return false;
        return true;
      }),
    [keys, query, envFilter]
  );

  const stats = useMemo(
    () => ({
      total: keys.length,
      live: keys.filter((k) => k.env === "live").length,
      requests: keys.reduce((a, k) => a + k.requests, 0),
    }),
    [keys]
  );

  const generate = async () => {
    if (generating) return;
    const trimmed = name.trim();
    const errs: { name?: string; scopes?: string; form?: string } = {};
    if (!trimmed) errs.name = "Give the key a name first.";
    else if (trimmed.length > 60) errs.name = "Name must be 60 characters or fewer.";
    else if (keys.some((k) => k.name.toLowerCase() === trimmed.toLowerCase()))
      errs.name = "A key with that name already exists.";
    if (scopes.length === 0) errs.scopes = "Select at least one scope.";
    if (Object.keys(errs).length) {
      setFieldErrors(errs);
      return;
    }
    setFieldErrors({});
    setGenerating(true);
    try {
      await new Promise((r) => setTimeout(r, 250));
      if (typeof crypto === "undefined" || !crypto.getRandomValues) {
        throw new Error("Secure random not available in this browser.");
      }
      const rand = Math.random().toString(36).slice(2, 14).padEnd(12, "x");
      const prefix = `gk_${env}_${rand.slice(0, 4)}`;
      const key: ApiKey = {
        id: `k${Date.now()}`,
        name: trimmed,
        key: `gk_${env}_${rand}${Math.random().toString(36).slice(2, 22)}`,
        prefix,
        scopes,
        env,
        created: "just now",
        lastUsed: "never",
        requests: 0,
      };
      setKeys((prev) => [key, ...prev]);
      setReveal((r) => ({ ...r, [key.id]: true }));
      setName("");
      toast.success("API key generated", {
        description: "Copy it now — the full value won't be shown again.",
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      setFieldErrors({ form: message });
      toast.error("Couldn't generate key", { description: message });
    } finally {
      setGenerating(false);
    }
  };


  const copy = async (value: string, label = "Copied") => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(label);
    } catch {
      toast.error("Clipboard blocked", { description: "Copy the value manually from the field." });
    }
  };

  const doRotate = async (id: string) => {
    setWorking(true);
    try {
      await new Promise((r) => setTimeout(r, 200));
      const target = keys.find((k) => k.id === id);
      if (!target) throw new Error("Key not found — it may have already been revoked.");
      setKeys((prev) =>
        prev.map((k) =>
          k.id === id
            ? { ...k, key: `${k.prefix}${Math.random().toString(36).slice(2, 30)}`, lastUsed: "just rotated" }
            : k
        )
      );
      setReveal((r) => ({ ...r, [id]: true }));
      toast.success("Key rotated", { description: "Update your agents with the new value." });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      toast.error("Rotation failed", { description: message });
    } finally {
      setWorking(false);
      setConfirm(null);
    }
  };

  const doRevoke = async (id: string) => {
    setWorking(true);
    try {
      await new Promise((r) => setTimeout(r, 200));
      const exists = keys.some((k) => k.id === id);
      if (!exists) throw new Error("Key not found.");
      setKeys((prev) => prev.filter((k) => k.id !== id));
      setReveal((r) => {
        const next = { ...r };
        delete next[id];
        return next;
      });
      toast.success("Key revoked", { description: "Requests using this key will now fail." });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      toast.error("Revoke failed", { description: message });
    } finally {
      setWorking(false);
      setConfirm(null);
    }
  };

  const toggleScope = (s: Scope) =>
    setScopes((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));

  return (
    <div className="p-8 md:p-12 max-w-6xl mx-auto space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-script text-signal text-lg">agent credentials</p>
          <h1 className="font-display text-4xl mt-1">API keys</h1>
          <p className="text-sm text-muted-foreground mt-2 max-w-xl">
            Keys authenticate your agents against GATEWAY. Rotate on a schedule and
            never commit them to source control.
          </p>
        </div>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { l: "Total keys", v: stats.total.toString(), i: KeyRound },
          { l: "Live keys", v: stats.live.toString(), i: Shield },
          { l: "Requests (30d)", v: stats.requests.toLocaleString(), i: Activity },
        ].map((s) => (
          <div key={s.l} className="rounded-2xl border border-border bg-card p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-[0.16em] text-muted-foreground">{s.l}</span>
              <s.i size={14} className="text-signal" aria-hidden />
            </div>
            <div className="font-display text-3xl mt-3">{s.v}</div>
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-border bg-card p-6 space-y-5">
        <div>
          <h2 className="font-display text-2xl">Generate a new key</h2>
          <p className="text-sm text-muted-foreground mt-1">
            The full key is shown once. Store it in a secret manager.
          </p>
        </div>
        <div className="grid md:grid-cols-[1fr_auto_auto_auto] gap-3">
          <input
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (fieldErrors.name) setFieldErrors((f) => ({ ...f, name: undefined }));
            }}
            onKeyDown={(e) => { if (e.key === "Enter") generate(); }}
            placeholder="Key name (e.g. Production agent)"
            aria-label="Key name"
            aria-invalid={!!fieldErrors.name}
            aria-describedby={fieldErrors.name ? "apikey-name-err" : undefined}
            maxLength={60}
            disabled={generating}
            className={`w-full px-4 py-2.5 rounded-full border bg-background text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60 ${
              fieldErrors.name ? "border-destructive" : "border-border"
            }`}
          />
          <div className="flex gap-1.5" role="tablist" aria-label="Environment">
            {(["live", "test"] as const).map((e) => (
              <button
                key={e}
                role="tab"
                aria-selected={env === e}
                onClick={() => setEnv(e)}
                className={`px-3 py-2 rounded-full text-xs uppercase tracking-[0.16em] border ${
                  env === e ? "border-foreground bg-foreground text-background" : "border-border text-muted-foreground"
                }`}
              >
                {e}
              </button>
            ))}
          </div>
          <div className="flex gap-1.5" role="group" aria-label="Scopes">
            {(["read", "write", "admin"] as Scope[]).map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={scopes.includes(s)}
                onClick={() => toggleScope(s)}
                className={`px-3 py-2 rounded-full text-xs uppercase tracking-[0.16em] border ${
                  scopes.includes(s) ? "border-signal text-signal" : "border-border text-muted-foreground"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
          <button
            onClick={generate}
            disabled={generating}
            aria-busy={generating}
            className="inline-flex items-center justify-center gap-2 bg-foreground text-background px-5 py-2.5 rounded-full text-sm font-medium hover:bg-foreground/90 transition button-glow disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <Plus size={14} aria-hidden /> {generating ? "Generating…" : "Generate"}
          </button>
        </div>
        {(fieldErrors.name || fieldErrors.scopes || fieldErrors.form) && (
          <div className="space-y-1" aria-live="polite">
            {fieldErrors.name && (
              <p id="apikey-name-err" role="alert" className="text-xs text-destructive">
                {fieldErrors.name}
              </p>
            )}
            {fieldErrors.scopes && (
              <p role="alert" className="text-xs text-destructive">
                {fieldErrors.scopes}
              </p>
            )}
            {fieldErrors.form && (
              <p role="alert" className="text-xs text-destructive flex items-start gap-1.5">
                <AlertTriangle size={12} className="mt-0.5" aria-hidden /> {fieldErrors.form}
              </p>
            )}
          </div>
        )}
        <div className="flex items-start gap-2 text-xs text-muted-foreground border border-border/60 rounded-xl p-3">
          <AlertTriangle size={14} className="text-signal mt-0.5" aria-hidden />
          Admin scope allows key rotation and endpoint deletion. Grant sparingly.
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center gap-3 justify-between">
          <label className="relative flex-1 max-w-md">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search keys…"
              aria-label="Search API keys"
              className="w-full pl-9 pr-3 py-2 rounded-full border border-border bg-card text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
          <div className="flex gap-1.5" role="tablist" aria-label="Filter environment">
            {(["all", "live", "test"] as const).map((f) => (
              <button
                key={f}
                role="tab"
                aria-selected={envFilter === f}
                onClick={() => setEnvFilter(f)}
                className={`px-3 py-1.5 rounded-full text-xs uppercase tracking-[0.16em] border ${
                  envFilter === f ? "border-foreground bg-foreground text-background" : "border-border text-muted-foreground"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card divide-y divide-border">
          {filtered.map((k) => {
            const shown = reveal[k.id];
            return (
              <div key={k.id} className="p-5 flex flex-wrap md:flex-nowrap items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-signal/10 text-signal flex items-center justify-center shrink-0">
                  <KeyRound size={16} aria-hidden />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-lg truncate">{k.name}</span>
                    <span className={`text-[10px] uppercase tracking-[0.16em] px-2 py-0.5 rounded-full border ${
                      k.env === "live" ? "border-signal/50 text-signal" : "border-border text-muted-foreground"
                    }`}>{k.env}</span>
                    {k.scopes.map((s) => (
                      <span key={s} className="text-[10px] uppercase tracking-[0.16em] px-2 py-0.5 rounded-full border border-border text-muted-foreground">
                        {s}
                      </span>
                    ))}
                  </div>
                  <div className="mt-1.5 flex items-center gap-2 text-xs">
                    <code className="font-mono text-muted-foreground truncate max-w-[420px]">
                      {shown ? k.key : `${k.prefix}…${k.key.slice(-4)}`}
                    </code>
                    <button
                      onClick={() => setReveal((r) => ({ ...r, [k.id]: !r[k.id] }))}
                      className="p-1 rounded hover:bg-accent transition"
                      aria-label={shown ? "Hide key" : "Reveal key"}
                    >
                      {shown ? <EyeOff size={12} /> : <Eye size={12} />}
                    </button>
                  </div>
                  <div className="mt-1 text-[11px] text-muted-foreground flex flex-wrap gap-x-4 gap-y-0.5">
                    <span>Created {k.created}</span>
                    <span className="flex items-center gap-1">
                      <CircleCheck size={10} className="text-signal" aria-hidden /> Last used {k.lastUsed}
                    </span>
                    <span>{k.requests.toLocaleString()} requests</span>
                  </div>
                </div>
                <div className="flex gap-1 ml-auto">
                  <button
                    onClick={() => copy(k.key, "Key copied")}
                    className="p-2 hover:bg-accent rounded-full transition"
                    aria-label={`Copy ${k.name}`}
                  >
                    <Copy size={14} aria-hidden />
                  </button>
                  <button
                    onClick={() => setConfirm({ kind: "rotate", id: k.id, name: k.name })}
                    className="p-2 hover:bg-accent rounded-full transition"
                    aria-label={`Rotate ${k.name}`}
                  >
                    <RefreshCw size={14} aria-hidden />
                  </button>
                  <button
                    onClick={() => setConfirm({ kind: "revoke", id: k.id, name: k.name, env: k.env })}
                    className="p-2 hover:bg-destructive/10 text-destructive rounded-full transition"
                    aria-label={`Revoke ${k.name}`}
                  >
                    <Trash2 size={14} aria-hidden />
                  </button>
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div className="p-10 text-center text-sm text-muted-foreground">
              No keys match those filters.
            </div>
          )}
        </div>
      </section>

      <AlertDialog open={!!confirm} onOpenChange={(o) => { if (!o && !working) setConfirm(null); }}>
        <AlertDialogContent>
          {confirm?.kind === "rotate" && (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>Rotate “{confirm.name}”?</AlertDialogTitle>
                <AlertDialogDescription>
                  The current secret stops working immediately. Any agent still using it
                  will fail until you deploy the new value.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={working}>Cancel</AlertDialogCancel>
                <AlertDialogAction disabled={working} onClick={() => doRotate(confirm.id)}>
                  {working ? "Rotating…" : "Rotate key"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </>
          )}
          {confirm?.kind === "revoke" && (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>Revoke “{confirm.name}”?</AlertDialogTitle>
                <AlertDialogDescription>
                  {confirm.env === "live"
                    ? "This is a LIVE key. All production traffic authenticating with it will start failing right away."
                    : "This key will be permanently removed. You can generate a new one at any time."}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={working}>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  disabled={working}
                  onClick={() => doRevoke(confirm.id)}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  {working ? "Revoking…" : "Revoke key"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
