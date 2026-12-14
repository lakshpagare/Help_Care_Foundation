import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** URL-driven pagination (works without JavaScript). */
export function Pagination({ page, pages, basePath, params, labels }: {
  page: number; pages: number; basePath: string; params: Record<string, string | undefined>; labels: { previous: string; next: string };
}) {
  if (pages <= 1) return null;
  const href = (p: number) => {
    const sp = new URLSearchParams(Object.entries({ ...params, page: String(p) }).filter(([, v]) => v) as [string, string][]);
    return `${basePath}?${sp.toString()}`;
  };
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
  return (
    <nav aria-label="Pagination" className="mt-12 flex items-center justify-center gap-2">
      <Link aria-disabled={page <= 1} href={href(Math.max(1, page - 1))} className={cn("chip gap-1", page <= 1 && "pointer-events-none opacity-40")}>
        <ChevronLeft className="h-4 w-4" /> <span className="hidden sm:inline">{labels.previous}</span>
      </Link>
      {nums.map((n, i) => (
        <span key={n} className="flex items-center gap-2">
          {i > 0 && n - nums[i - 1] > 1 && <span className="text-muted">…</span>}
          <Link href={href(n)} aria-current={n === page ? "page" : undefined} className={cn("chip min-w-10 justify-center px-3", n === page && "chip-active")}>{n}</Link>
        </span>
      ))}
      <Link aria-disabled={page >= pages} href={href(Math.min(pages, page + 1))} className={cn("chip gap-1", page >= pages && "pointer-events-none opacity-40")}>
        <span className="hidden sm:inline">{labels.next}</span> <ChevronRight className="h-4 w-4" />
      </Link>
    </nav>
  );
}
