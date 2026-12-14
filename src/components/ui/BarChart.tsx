/** Dependency-free responsive SVG bar chart. */
export function BarChart({ data, format = (n: number) => n.toLocaleString("en-IN"), height = 240, color = "#26734D" }: {
  data: { label: string; value: number }[]; format?: (n: number) => string; height?: number; color?: string;
}) {
  if (!data.length) return <div className="grid h-40 place-items-center text-sm text-muted">No data</div>;
  const max = Math.max(...data.map((d) => d.value), 1);
  const W = Math.max(320, data.length * 56);
  const H = height;
  const pad = { t: 24, b: 36, l: 8, r: 8 };
  const bw = (W - pad.l - pad.r) / data.length;
  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full min-w-[320px]" role="img" aria-label="Bar chart">
        {[0.25, 0.5, 0.75, 1].map((g) => (
          <line key={g} x1={pad.l} x2={W - pad.r} y1={pad.t + (H - pad.t - pad.b) * (1 - g)} y2={pad.t + (H - pad.t - pad.b) * (1 - g)} stroke="#E6E2D4" strokeDasharray="3 4" />
        ))}
        {data.map((d, i) => {
          const h = ((H - pad.t - pad.b) * d.value) / max;
          const x = pad.l + i * bw + bw * 0.18;
          const y = H - pad.b - h;
          return (
            <g key={i}>
              <title>{`${d.label}: ${format(d.value)}`}</title>
              <rect x={x} y={y} width={bw * 0.64} height={Math.max(h, d.value > 0 ? 2 : 0)} rx={6} fill={color} opacity={0.9} />
              {d.value > 0 && <text x={x + bw * 0.32} y={y - 6} textAnchor="middle" fontSize="10" fill="#727B73">{format(d.value)}</text>}
              <text x={x + bw * 0.32} y={H - 14} textAnchor="middle" fontSize="11" fill="#202820">{d.label.length > 10 ? d.label.slice(0, 9) + "…" : d.label}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
