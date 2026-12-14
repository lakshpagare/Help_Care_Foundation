export function ProgressBar({ value, max, label }: { value: number; max: number; label?: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div>
      <div className="h-2 overflow-hidden rounded-full bg-cream-200" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
        <div className="h-full rounded-full bg-gradient-to-r from-leaf to-gold transition-[width] duration-700" style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-1.5 text-xs font-medium text-muted">{pct}% {label}</div>
    </div>
  );
}
