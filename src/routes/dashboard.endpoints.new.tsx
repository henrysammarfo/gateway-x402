import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, AlertTriangle } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/dashboard/endpoints/new")({
  head: () => ({
    meta: [
      { title: "Register endpoint · GATEWAY" },
      { name: "description", content: "Register a new x402 endpoint on the GATEWAY registry." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: NewEndpoint,
});

type Errors = Partial<Record<"url" | "name" | "description" | "price" | "form", string>>;

const inputCls =
  "mt-2 w-full px-4 py-2.5 rounded-xl border border-border bg-background text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function NewEndpoint() {
  const navigate = useNavigate();
  const [values, setValues] = useState({
    url: "",
    name: "",
    description: "",
    price: "0.01",
    category: "yield",
    tags: "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);

  const set = (k: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setValues((v) => ({ ...v, [k]: e.target.value }));
    if (errors[k as keyof Errors]) setErrors((prev) => ({ ...prev, [k]: undefined }));
  };

  const validate = (): Errors => {
    const e: Errors = {};
    try {
      const u = new URL(values.url);
      if (!/^https?:$/.test(u.protocol)) e.url = "URL must start with http:// or https://";
    } catch {
      e.url = "Enter a valid URL.";
    }
    if (!values.name.trim()) e.name = "Give it a memorable name.";
    else if (values.name.length > 60) e.name = "Name must be 60 characters or fewer.";
    if (values.description.trim().length < 10) e.description = "Add a short description (10+ characters).";
    const price = Number(values.price);
    if (!Number.isFinite(price) || price <= 0) e.price = "Price must be greater than 0.";
    if (price > 100) e.price = "Price must be under 100 USDC.";
    return e;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (submitting) return;
    const eMap = validate();
    if (Object.keys(eMap).length) {
      setErrors(eMap);
      toast.error("Fix the highlighted fields before continuing.");
      return;
    }
    setSubmitting(true);
    try {
      await new Promise((r) => setTimeout(r, 350));
      toast.success("Endpoint registered", { description: values.name });
      navigate({ to: "/dashboard/endpoints", search: { q: "", category: "all" } });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      setErrors({ form: message });
      toast.error("Couldn't register endpoint", { description: message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-8 md:p-12 max-w-3xl mx-auto space-y-10">
      <Link to="/dashboard/endpoints" search={{ q: "", category: "all" }} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft size={14} aria-hidden /> Endpoints
      </Link>
      <header>
        <p className="font-script text-signal text-lg">register</p>
        <h1 className="font-display text-4xl mt-1">Register a new endpoint</h1>
        <p className="text-sm text-muted-foreground mt-2">
          Add your x402 URL and pricing. Discovery indexes it within minutes.
        </p>
      </header>

      <form onSubmit={submit} noValidate className="rounded-2xl border border-border bg-card p-6 space-y-5">
        <Field label="URL" error={errors.url} htmlFor="ep-url">
          <input
            id="ep-url"
            value={values.url}
            onChange={set("url")}
            placeholder="https://…/x402/…"
            aria-invalid={!!errors.url}
            aria-describedby={errors.url ? "ep-url-err" : undefined}
            className={inputCls}
          />
        </Field>

        <Field label="Name" error={errors.name} htmlFor="ep-name">
          <input
            id="ep-name"
            value={values.name}
            onChange={set("name")}
            maxLength={60}
            placeholder="Give it a memorable name"
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? "ep-name-err" : undefined}
            className={inputCls}
          />
        </Field>

        <Field label="Description" error={errors.description} htmlFor="ep-desc">
          <textarea
            id="ep-desc"
            rows={4}
            value={values.description}
            onChange={set("description")}
            aria-invalid={!!errors.description}
            aria-describedby={errors.description ? "ep-desc-err" : undefined}
            className={`${inputCls} resize-none`}
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Price (USDC)" error={errors.price} htmlFor="ep-price">
            <input
              id="ep-price"
              type="number"
              step="0.001"
              min="0"
              value={values.price}
              onChange={set("price")}
              aria-invalid={!!errors.price}
              aria-describedby={errors.price ? "ep-price-err" : undefined}
              className={inputCls}
            />
          </Field>
          <Field label="Category" htmlFor="ep-cat">
            <select id="ep-cat" value={values.category} onChange={set("category")} className={inputCls}>
              {["yield", "data", "compute", "translation", "risk", "identity", "other"].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
        </div>

        <Field label="Tags" htmlFor="ep-tags">
          <input
            id="ep-tags"
            value={values.tags}
            onChange={set("tags")}
            placeholder="comma,separated,tags"
            className={inputCls}
          />
        </Field>

        {errors.form && (
          <div className="flex items-start gap-2 text-xs text-destructive border border-destructive/40 bg-destructive/5 rounded-xl p-3" role="alert">
            <AlertTriangle size={14} className="mt-0.5" aria-hidden />
            {errors.form}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          aria-busy={submitting}
          className="w-full inline-flex items-center justify-center gap-2 bg-foreground text-background px-6 py-3 rounded-full text-sm font-medium hover:bg-foreground/90 transition button-glow disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {submitting ? "Registering…" : "Create endpoint"}
        </button>
      </form>
    </div>
  );
}

function Field({
  label,
  error,
  htmlFor,
  children,
}: {
  label: string;
  error?: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${htmlFor}-err`} role="alert" className="mt-1.5 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
