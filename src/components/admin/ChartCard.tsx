import type { ReactNode } from "react";
import { BarChart } from "@/components/ui/BarChart";

export function ChartCard({ title, data, format, color, action }: { title: string; data: { label: string; value: number }[]; format?: (n: number) => string; color?: string; action?: ReactNode }) {
  return (
    <section className="card p-5">
      <div className="mb-4 flex items-center justify-between gap-2"><h2 className="font-semibold text-forest">{title}</h2>{action}</div>
      <BarChart data={data} format={format} color={color} />
    </section>
  );
}
