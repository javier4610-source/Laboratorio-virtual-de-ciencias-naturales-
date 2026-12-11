import { cn } from "@/lib/utils";

/** Marca de Academia Lía: dos bocadillos que se superponen (dos idiomas que conversan). */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("size-8 shrink-0", className)} aria-hidden>
      <defs>
        <linearGradient id="lia-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--brand-1)" />
          <stop offset="0.6" stopColor="var(--brand-2)" />
          <stop offset="1" stopColor="var(--brand-3)" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill="url(#lia-g)" />
      <path d="M9 12.5a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4h-6.5L12 26v-3.6a4 4 0 0 1-3-3.9z" fill="white" fillOpacity="0.95" />
      <path d="M17 21.5h7a4 4 0 0 0 4-4V16h1a3.5 3.5 0 0 1 3.5 3.5v5a3.5 3.5 0 0 1-2.5 3.36V31l-3.6-3h-5.9a3.5 3.5 0 0 1-3.5-3.5z" fill="white" fillOpacity="0.55" />
      <circle cx="14" cy="15.5" r="1.3" fill="var(--brand-1)" />
      <circle cx="18" cy="15.5" r="1.3" fill="var(--brand-2)" />
      <circle cx="22" cy="15.5" r="1.3" fill="var(--brand-3)" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="font-serif text-lg font-semibold tracking-tight">
        Academia <span className="text-brand-gradient">Lía</span>
      </span>
    </span>
  );
}
