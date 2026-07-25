import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import {
  User, Mail, MapPin, Globe, Github, Twitter, Camera, ShieldCheck,
  Calendar, Radio, Coins, Award,
} from "lucide-react";

export const Route = createFileRoute("/dashboard/profile")({
  head: () => ({
    meta: [
      { title: "Profile · GATEWAY" },
      { name: "description", content: "Manage your GATEWAY operator profile, bio, and public links." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const [form, setForm] = useState({
    displayName: "Henry Sam Marfo",
    handle: "henrysm",
    email: "operator@example.com",
    bio: "Operator at GATEWAY. Building auto-discovery and routing for x402 endpoints on Algorand.",
    location: "Remote",
    website: "https://gateway-sand-two.vercel.app",
    github: "henrysammarfo",
    twitter: "gateway_x402",
    visibility: "public" as "public" | "private",
  });
  const [saving, setSaving] = useState(false);

  const save = () => {
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      toast.success("Profile saved");
    }, 500);
  };

  const update = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="p-8 md:p-12 max-w-6xl mx-auto space-y-10">
      <header>
        <p className="font-script text-signal text-lg">who you are</p>
        <h1 className="font-display text-4xl mt-1">Profile</h1>
        <p className="text-sm text-muted-foreground mt-2 max-w-xl">
          Your public operator identity. Appears on the leaderboard and next to
          endpoints you register.
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="space-y-6">
          <div className="rounded-2xl border border-border bg-card p-6 text-center">
            <div className="relative w-24 h-24 mx-auto">
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-signal to-aurora flex items-center justify-center text-2xl font-display">
                {form.displayName.split(" ").map((n) => n[0]).slice(0, 2).join("")}
              </div>
              <button
                onClick={() => toast("Upload coming soon")}
                aria-label="Change avatar"
                className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-foreground text-background flex items-center justify-center hover:bg-foreground/90 transition"
              >
                <Camera size={14} aria-hidden />
              </button>
            </div>
            <h2 className="font-display text-xl mt-4">{form.displayName}</h2>
            <p className="text-sm text-muted-foreground">@{form.handle}</p>
            <span className="inline-flex items-center gap-1 mt-3 text-[10px] uppercase tracking-[0.16em] text-signal border border-signal/40 rounded-full px-2 py-0.5">
              <ShieldCheck size={10} aria-hidden /> Verified operator
            </span>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6 space-y-4">
            <h3 className="font-display text-lg">Operator stats</h3>
            {[
              { i: Radio, l: "Endpoints", v: "8" },
              { i: Coins, l: "Lifetime earnings", v: "$1,842.02" },
              { i: Award, l: "Uptime rank", v: "#12" },
              { i: Calendar, l: "Joined", v: "Jul 2026" },
            ].map((s) => (
              <div key={s.l} className="flex items-center gap-3 text-sm">
                <s.i size={14} className="text-signal" aria-hidden />
                <span className="text-muted-foreground flex-1">{s.l}</span>
                <span className="font-medium">{s.v}</span>
              </div>
            ))}
          </div>
        </aside>

        <div className="space-y-6">
          <section className="rounded-2xl border border-border bg-card p-6 space-y-5">
            <h2 className="font-display text-2xl">Basic info</h2>
            <div className="grid md:grid-cols-2 gap-4">
              <Field label="Display name" icon={User}>
                <input
                  value={form.displayName}
                  onChange={(e) => update("displayName", e.target.value)}
                  className={inputCls}
                />
              </Field>
              <Field label="Handle" icon={User}>
                <input
                  value={form.handle}
                  onChange={(e) => update("handle", e.target.value.replace(/\s/g, ""))}
                  className={inputCls}
                />
              </Field>
              <Field label="Email" icon={Mail}>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => update("email", e.target.value)}
                  className={inputCls}
                />
              </Field>
              <Field label="Location" icon={MapPin}>
                <input
                  value={form.location}
                  onChange={(e) => update("location", e.target.value)}
                  className={inputCls}
                />
              </Field>
            </div>
            <Field label="Bio">
              <textarea
                rows={3}
                value={form.bio}
                onChange={(e) => update("bio", e.target.value)}
                className={`${inputCls} resize-none`}
              />
              <div className="mt-1 text-[11px] text-muted-foreground text-right">
                {form.bio.length}/240
              </div>
            </Field>
          </section>

          <section className="rounded-2xl border border-border bg-card p-6 space-y-5">
            <h2 className="font-display text-2xl">Public links</h2>
            <div className="grid md:grid-cols-2 gap-4">
              <Field label="Website" icon={Globe}>
                <input value={form.website} onChange={(e) => update("website", e.target.value)} className={inputCls} />
              </Field>
              <Field label="GitHub" icon={Github}>
                <input value={form.github} onChange={(e) => update("github", e.target.value)} className={inputCls} />
              </Field>
              <Field label="Twitter / X" icon={Twitter}>
                <input value={form.twitter} onChange={(e) => update("twitter", e.target.value)} className={inputCls} />
              </Field>
              <Field label="Visibility">
                <div className="flex gap-1.5" role="tablist" aria-label="Profile visibility">
                  {(["public", "private"] as const).map((v) => (
                    <button
                      key={v}
                      role="tab"
                      aria-selected={form.visibility === v}
                      onClick={() => update("visibility", v)}
                      className={`px-3 py-2 rounded-full text-xs uppercase tracking-[0.16em] border ${
                        form.visibility === v ? "border-foreground bg-foreground text-background" : "border-border text-muted-foreground"
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </Field>
            </div>
          </section>

          <div className="flex justify-end gap-3">
            <button
              onClick={() => toast("Reverted")}
              className="px-5 py-2.5 rounded-full text-sm border border-border hover:bg-accent transition"
            >
              Cancel
            </button>
            <button
              onClick={save}
              disabled={saving}
              className="inline-flex items-center gap-2 bg-foreground text-background px-5 py-2.5 rounded-full text-sm font-medium hover:bg-foreground/90 transition button-glow disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save profile"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const inputCls =
  "w-full px-4 py-2.5 rounded-xl border border-border bg-background text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function Field({
  label,
  icon: Icon,
  children,
}: {
  label: string;
  icon?: React.ComponentType<{ size?: number; className?: string; "aria-hidden"?: boolean }>;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="flex items-center gap-1.5 text-xs uppercase tracking-[0.16em] text-muted-foreground mb-2">
        {Icon && <Icon size={12} aria-hidden />}
        {label}
      </span>
      {children}
    </label>
  );
}
