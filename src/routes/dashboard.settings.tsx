import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import {
  Bell, Lock, CreditCard, Palette, Trash2, Download, LogOut, Globe, Zap,
  ChevronRight, ShieldAlert,
} from "lucide-react";
import { NetworkSwitch, useGatewayNetwork } from "@/components/site/NetworkSwitch";
import { getGatewayApiUrl } from "@/lib/network";

type Section = "general" | "notifications" | "security" | "billing" | "appearance" | "danger";

const SECTION_IDS = ["general", "notifications", "security", "billing", "appearance", "danger"] as const;

const searchSchema = z.object({
  tab: z.enum(SECTION_IDS).optional().default("general"),
});

export const Route = createFileRoute("/dashboard/settings")({
  validateSearch: (s) => searchSchema.parse(s),
  head: () => ({
    meta: [
      { title: "Settings · GATEWAY" },
      { name: "description", content: "Notifications, security, billing, and account preferences for GATEWAY." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SettingsPage,
});

const sections: { id: Section; label: string; icon: React.ComponentType<{ size?: number; "aria-hidden"?: boolean }> }[] = [
  { id: "general", label: "General", icon: Globe },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "security", label: "Security", icon: Lock },
  { id: "billing", label: "Billing", icon: CreditCard },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "danger", label: "Danger zone", icon: ShieldAlert },
];

function SettingsPage() {
  const { tab: section } = Route.useSearch();
  const navigate = useNavigate({ from: "/dashboard/settings" });
  const setSection = (id: Section) =>
    navigate({ search: { tab: id }, replace: false });
  const [notif, setNotif] = useState({
    settle: true,
    downtime: true,
    weekly: true,
    marketing: false,
    security: true,
  });
  const [twoFactor, setTwoFactor] = useState(true);
  const [density, setDensity] = useState<"comfortable" | "compact">("comfortable");
  const [language, setLanguage] = useState("en");
  const [timezone, setTimezone] = useState("Africa/Accra");

  return (
    <div className="p-8 md:p-12 max-w-6xl mx-auto space-y-10">
      <header>
        <p className="font-script text-signal text-lg">preferences</p>
        <h1 className="font-display text-4xl mt-1">Settings</h1>
      </header>

      <div className="grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
        <nav className="rounded-2xl border border-border bg-card p-2 h-fit lg:sticky lg:top-6" aria-label="Settings sections">
          {sections.map((s) => {
            const active = section === s.id;
            return (
              <button
                key={s.id}
                onClick={() => setSection(s.id)}
                aria-current={active ? "page" : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition text-left ${
                  active ? "bg-foreground/[0.06] text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-foreground/[0.03]"
                }`}
              >
                <s.icon size={14} aria-hidden />
                <span className="flex-1">{s.label}</span>
                {active && <ChevronRight size={12} aria-hidden />}
              </button>
            );
          })}
        </nav>

        <div className="space-y-6">
          {section === "general" && (
            <Card title="General" desc="Regional preferences and Algorand settlement network.">
              <div className="space-y-4">
                <div className="block">
                  <span className="text-xs uppercase tracking-[0.16em] text-muted-foreground mb-2 block">
                    Algorand network
                  </span>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <NetworkSwitch />
                    <NetworkStatusLine />
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Short names match{" "}
                    <a
                      href="https://github.com/algorandecosystem/caddy-x402avm"
                      className="underline underline-offset-2 hover:text-foreground"
                      target="_blank"
                      rel="noreferrer"
                    >
                      caddy-x402avm
                    </a>
                    {" "}
                    (<code className="text-[11px]">algorand-testnet</code> /{" "}
                    <code className="text-[11px]">algorand-mainnet</code>). Mainnet unlocks when the
                    mainnet API is live.
                  </p>
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                  <Field label="Language">
                    <select value={language} onChange={(e) => setLanguage(e.target.value)} className={inputCls}>
                      <option value="en">English</option>
                      <option value="fr">Français</option>
                      <option value="es">Español</option>
                    </select>
                  </Field>
                  <Field label="Timezone">
                    <select value={timezone} onChange={(e) => setTimezone(e.target.value)} className={inputCls}>
                      <option>Africa/Accra</option>
                      <option>UTC</option>
                      <option>Europe/London</option>
                      <option>America/New_York</option>
                    </select>
                  </Field>
                </div>
              </div>
              <SaveRow onSave={() => toast.success("General settings saved")} />
            </Card>
          )}

          {section === "notifications" && (
            <Card title="Notifications" desc="Choose what lands in your inbox.">
              <div className="divide-y divide-border">
                {[
                  { k: "settle" as const, l: "Routed transaction settled", d: "Every time your endpoint earns." },
                  { k: "downtime" as const, l: "Endpoint dropped below 95% uptime", d: "Health alerts within 60s." },
                  { k: "weekly" as const, l: "Weekly earnings summary", d: "Monday morning digest." },
                  { k: "security" as const, l: "Security alerts", d: "Sign-ins from new devices." },
                  { k: "marketing" as const, l: "Product updates", d: "New features, no more than monthly." },
                ].map((row) => (
                  <div key={row.k} className="py-4 flex items-start gap-4">
                    <div className="flex-1">
                      <div className="text-sm font-medium">{row.l}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">{row.d}</div>
                    </div>
                    <Toggle
                      on={notif[row.k]}
                      onChange={(v) => setNotif((n) => ({ ...n, [row.k]: v }))}
                      label={row.l}
                    />
                  </div>
                ))}
              </div>
              <SaveRow onSave={() => toast.success("Notification preferences saved")} />
            </Card>
          )}

          {section === "security" && (
            <>
              <Card title="Password" desc="Rotate every 90 days.">
                <div className="grid md:grid-cols-3 gap-3">
                  <input type="password" placeholder="Current password" className={inputCls} />
                  <input type="password" placeholder="New password" className={inputCls} />
                  <input type="password" placeholder="Confirm new" className={inputCls} />
                </div>
                <SaveRow label="Update password" onSave={() => toast.success("Password updated")} />
              </Card>
              <Card title="Two-factor authentication" desc="TOTP via authenticator app.">
                <div className="flex items-center gap-4">
                  <div className="flex-1">
                    <div className="text-sm font-medium">Authenticator app</div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {twoFactor ? "Enabled — codes required at sign-in." : "Disabled."}
                    </div>
                  </div>
                  <Toggle on={twoFactor} onChange={setTwoFactor} label="Two-factor" />
                </div>
              </Card>
              <Card title="Active sessions" desc="Sign out devices you no longer use.">
                <ul className="divide-y divide-border">
                  {[
                    { d: "MacBook Pro · Accra", when: "active now", current: true },
                    { d: "iPhone 15 · Accra", when: "2h ago", current: false },
                    { d: "Chrome · Lagos", when: "3d ago", current: false },
                  ].map((s, i) => (
                    <li key={i} className="py-3 flex items-center gap-3">
                      <div className="flex-1">
                        <div className="text-sm">{s.d} {s.current && <span className="ml-2 text-[10px] uppercase tracking-[0.16em] text-signal">this device</span>}</div>
                        <div className="text-xs text-muted-foreground">{s.when}</div>
                      </div>
                      {!s.current && (
                        <button onClick={() => toast("Signed out")} className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
                          <LogOut size={12} aria-hidden /> Sign out
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </Card>
            </>
          )}

          {section === "billing" && (
            <>
              <Card title="Plan" desc="Operator · $0 base + 2.5% routing fee.">
                <div className="rounded-xl border border-border p-4 flex items-center gap-4">
                  <Zap size={16} className="text-signal" aria-hidden />
                  <div className="flex-1">
                    <div className="text-sm font-medium">Operator plan</div>
                    <div className="text-xs text-muted-foreground">Unlimited endpoints, priority discovery.</div>
                  </div>
                  <button className="text-xs border border-border rounded-full px-3 py-1.5 hover:bg-accent transition">
                    Change plan
                  </button>
                </div>
              </Card>
              <Card title="Payout method" desc="USDC settles to your operator wallet.">
                <div className="rounded-xl border border-border p-4 font-mono text-xs">
                  GATE7XYZABC123456789OPERATORXYZ…ALGO
                </div>
              </Card>
              <Card title="Invoices" desc="Downloadable receipts.">
                <ul className="divide-y divide-border">
                  {[
                    { m: "July 2026", v: "$28.42" },
                    { m: "June 2026", v: "$21.10" },
                    { m: "May 2026", v: "$14.02" },
                  ].map((i) => (
                    <li key={i.m} className="py-3 flex items-center gap-3">
                      <div className="flex-1 text-sm">{i.m}</div>
                      <div className="text-sm text-muted-foreground">{i.v}</div>
                      <button
                        onClick={() => toast.success(`Downloading ${i.m}`)}
                        className="text-xs inline-flex items-center gap-1 border border-border rounded-full px-3 py-1.5 hover:bg-accent transition"
                      >
                        <Download size={12} aria-hidden /> PDF
                      </button>
                    </li>
                  ))}
                </ul>
              </Card>
            </>
          )}

          {section === "appearance" && (
            <Card title="Appearance" desc="Adjust density and defaults.">
              <Field label="Density">
                <div className="flex gap-1.5" role="tablist" aria-label="Density">
                  {(["comfortable", "compact"] as const).map((d) => (
                    <button
                      key={d}
                      role="tab"
                      aria-selected={density === d}
                      onClick={() => setDensity(d)}
                      className={`px-3 py-2 rounded-full text-xs uppercase tracking-[0.16em] border ${
                        density === d ? "border-foreground bg-foreground text-background" : "border-border text-muted-foreground"
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </Field>
              <p className="text-xs text-muted-foreground">
                Theme toggle lives in the top bar for quick access.
              </p>
              <SaveRow onSave={() => toast.success("Appearance saved")} />
            </Card>
          )}

          {section === "danger" && (
            <Card title="Danger zone" desc="Irreversible actions.">
              <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 space-y-4">
                <div>
                  <div className="text-sm font-medium">Export account data</div>
                  <div className="text-xs text-muted-foreground mt-0.5">Full JSON export of endpoints, keys, and history.</div>
                  <button
                    onClick={() => toast.success("Export queued")}
                    className="mt-3 inline-flex items-center gap-2 text-xs border border-border rounded-full px-3 py-1.5 hover:bg-accent transition"
                  >
                    <Download size={12} aria-hidden /> Request export
                  </button>
                </div>
                <div className="border-t border-destructive/20 pt-4">
                  <div className="text-sm font-medium text-destructive">Delete account</div>
                  <div className="text-xs text-muted-foreground mt-0.5">Removes endpoints, keys, and history after 30 days.</div>
                  <button
                    onClick={() => toast.error("Are you sure? Type your handle to confirm.")}
                    className="mt-3 inline-flex items-center gap-2 text-xs bg-destructive text-destructive-foreground rounded-full px-3 py-1.5 hover:bg-destructive/90 transition"
                  >
                    <Trash2 size={12} aria-hidden /> Delete account
                  </button>
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

const inputCls =
  "w-full px-4 py-2.5 rounded-xl border border-border bg-background text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function Card({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-6 space-y-5">
      <div>
        <h2 className="font-display text-2xl">{title}</h2>
        {desc && <p className="text-sm text-muted-foreground mt-1">{desc}</p>}
      </div>
      {children}
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs uppercase tracking-[0.16em] text-muted-foreground mb-2 block">{label}</span>
      {children}
    </label>
  );
}

function SaveRow({ onSave, label = "Save changes" }: { onSave: () => void; label?: string }) {
  return (
    <div className="flex justify-end">
      <button
        onClick={onSave}
        className="bg-foreground text-background px-5 py-2.5 rounded-full text-sm font-medium hover:bg-foreground/90 transition button-glow"
      >
        {label}
      </button>
    </div>
  );
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative w-10 h-6 rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        on ? "bg-signal" : "bg-border"
      }`}
    >
      <span
        className={`absolute top-0.5 w-5 h-5 rounded-full bg-background shadow transition-transform ${
          on ? "translate-x-4" : "translate-x-0.5"
        }`}
      />
    </button>
  );
}

function NetworkStatusLine() {
  const { selected } = useGatewayNetwork();
  return (
    <p className="text-xs text-muted-foreground font-mono truncate max-w-[280px]" title={getGatewayApiUrl()}>
      {selected.id} · ASA {selected.usdc_asa}
    </p>
  );
}
