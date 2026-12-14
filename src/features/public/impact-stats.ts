import type { Dictionary } from "@/i18n";
import type { ImpactData } from "@/services/public-data";
import { lt } from "@/lib/utils";

export type Stat = { value: number; label: string; demo?: boolean };

const COMPUTED_LABEL: Record<string, keyof Dictionary["impact"]> = {
  "projects-completed": "projectsCompleted",
  "projects-active": "projectsActive",
  "assistance-completed": "assistanceCompleted",
  volunteers: "volunteers",
  donors: "donors",
};

/**
 * Builds the list of impact stats to show publicly:
 *  1. admin-entered metrics marked verified (latest year per key), never demo;
 *  2. otherwise numbers computed from real database records;
 *  3. demo metrics only if nothing real exists — and always flagged DEMO.
 */
export function buildStats(impact: ImpactData, dict: Dictionary, locale: string, max = 4): { stats: Stat[]; isDemo: boolean } {
  const latest = new Map<string, ImpactData["metrics"][number]>();
  for (const m of impact.metrics) {
    const cur = latest.get(m.key);
    if (!cur || (m.year ?? 0) > (cur.year ?? 0)) latest.set(m.key, m);
  }
  const all = [...latest.values()];
  const verified = all.filter((m) => m.verified && !m.isDemo).map((m) => ({ value: m.value, label: lt(m.label, locale) }));
  const computed = impact.computed.filter((c) => c.value > 0).map((c) => ({ value: c.value, label: dict.impact[COMPUTED_LABEL[c.key]] as string }));
  const real = [...verified, ...computed].slice(0, max);
  if (real.length) return { stats: real, isDemo: false };
  const demo = all.filter((m) => m.isDemo).slice(0, max).map((m) => ({ value: m.value, label: lt(m.label, locale), demo: true }));
  return { stats: demo, isDemo: demo.length > 0 };
}
