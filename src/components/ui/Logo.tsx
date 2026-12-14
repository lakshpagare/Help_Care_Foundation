import { cn } from "@/lib/utils";

/** Foundation mark: two leaf-shaped hands forming a heart, with a sprouting leaf. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("h-10 w-10", className)} aria-hidden="true">
      <path d="M32 55C18 45 8 35 9 24.5 10 15 20 11 27 17c3 2.5 4.5 5 5 7.5Z" fill="#26734D" />
      <path d="M32 55c14-10 24-20 23-30.5C54 15 44 11 37 17c-3 2.5-4.5 5-5 7.5Z" fill="#174B35" />
      <path d="M15 30c3.5 7.5 9.5 12.5 17 16M49 30c-3.5 7.5-9.5 12.5-17 16" stroke="#F8F5EA" strokeWidth="2" strokeLinecap="round" fill="none" opacity=".85" />
      <path d="M32 24.5c-.3-8 3-14 10.5-17.5.3 7.5-3.6 13.3-10.5 17.5Z" fill="#D6AE53" />
      <path d="M31.5 23c-1.6-5.4-5-8.7-10.5-10 .8 5.4 4.4 8.9 10.5 10Z" fill="#E7C97F" />
    </svg>
  );
}

export function Logo({ name, tagline, light = false, className }: { name: string; tagline: string; light?: boolean; className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <LogoMark className="h-10 w-10 shrink-0 sm:h-11 sm:w-11" />
      <span className="flex min-w-0 flex-col leading-tight">
        <span className={cn("font-display text-[17px] font-semibold tracking-tight sm:text-lg", light ? "text-white" : "text-forest")}>{name}</span>
        <span className={cn("truncate text-[11px] font-medium tracking-wide sm:text-xs", light ? "text-gold" : "text-gold-600")}>{tagline}</span>
      </span>
    </span>
  );
}
