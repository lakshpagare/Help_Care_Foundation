export function DemoBadge({ label = "DEMO", className = "" }: { label?: string; className?: string }) {
  return (
    <span className={`inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-amber-800 ring-1 ring-amber-300 ${className}`} title="Demo record — not real data">
      {label}
    </span>
  );
}
