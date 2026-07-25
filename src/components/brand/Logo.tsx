import { cn } from "@/lib/utils";

export function LogoMark({ className, size = 28 }: { className?: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("shrink-0", className)}
      aria-label="GATEWAY monogram"
    >
      <defs>
        <linearGradient id="gw-beam" x1="24" y1="4" x2="24" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="currentColor" stopOpacity="0" />
          <stop offset="0.5" stopColor="currentColor" stopOpacity="1" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* Arch */}
      <path
        d="M6 42 V22 C6 12.0589 14.0589 4 24 4 C33.9411 4 42 12.0589 42 22 V42"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Inner arch */}
      <path
        d="M14 42 V24 C14 18.4772 18.4772 14 24 14 C29.5228 14 34 18.4772 34 24 V42"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeOpacity="0.55"
      />
      {/* Beam */}
      <rect x="23" y="4" width="2" height="40" fill="url(#gw-beam)" />
      {/* Base line */}
      <path d="M4 43 H44" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}

export function LogoWordmark({ className, showTagline = false }: { className?: string; showTagline?: boolean }) {
  return (
    <div className={cn("inline-flex items-center gap-2.5 leading-none", className)}>
      <LogoMark className="text-signal" size={26} />
      <div className="flex flex-col">
        <span className="font-display italic text-[1.35rem] tracking-[0.18em] text-foreground">
          GATEWAY
        </span>
        {showTagline && (
          <span className="font-script text-signal/80 text-xs -mt-0.5">
            discovery layer
          </span>
        )}
      </div>
    </div>
  );
}
