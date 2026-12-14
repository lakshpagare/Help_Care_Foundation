import { adminRoute, HttpError, ok } from "@/lib/api";
import { buildReport, REPORT_TYPES, type ReportType } from "@/services/reports";
import { fileResponse, toCsv } from "@/services/csv";
import { tablePdf } from "@/services/pdf";
import { audit } from "@/services/audit";

/**
 * GET /api/reports/{donations|donations-yearly|donations-category|projects|expenses|beneficiaries|volunteers|events|annual|impact}
 *   ?year=2026&format=json|csv|pdf&includeDemo=false
 */
export const GET = adminRoute<{ type: string }>("reports", "read", async (req, { params, session }) => {
  if (!(params.type in REPORT_TYPES)) throw new HttpError(404, "Unknown report");
  const sp = new URL(req.url).searchParams;
  const year = Math.min(2100, Math.max(2000, Number(sp.get("year")) || new Date().getFullYear()));
  const includeDemo = sp.get("includeDemo") === "true";
  const format = sp.get("format") || "json";
  const r = await buildReport(params.type as ReportType, year, includeDemo);
  if (format === "json") return ok(r);
  await audit(session, "export", "reports", params.type, `${r.title} ${year} (${format})`);
  const name = `${params.type}-report-${year}`;
  if (format === "csv") {
    const summaryRows = r.summary.map(([k, v]) => [k, v]);
    const csv = toCsv(r.columns, [...r.rows, [], ...summaryRows]);
    return fileResponse(csv, `${name}.csv`, "text/csv; charset=utf-8");
  }
  if (format === "pdf") return fileResponse(await tablePdf(r.title, r.subtitle, r.columns, r.rows, r.summary), `${name}.pdf`, "application/pdf");
  throw new HttpError(400, "Unsupported format");
});
