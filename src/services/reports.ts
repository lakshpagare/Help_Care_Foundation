import "server-only";
import { AssistanceRecord, Beneficiary, Donation, Event, Expense, Project, Volunteer, VolunteerApplication, EventRegistration } from "@/models";
import { toRupees, formatINR } from "@/lib/money";

export const REPORT_TYPES = {
  donations: "Monthly Donation Report",
  "donations-yearly": "Yearly Donation Report",
  "donations-category": "Category-wise Donation Report",
  projects: "Project-wise Report",
  expenses: "Expense Report",
  beneficiaries: "Beneficiary Report",
  volunteers: "Volunteer Report",
  events: "Event Report",
  annual: "Annual Activity Report",
  impact: "Impact Report",
} as const;
export type ReportType = keyof typeof REPORT_TYPES;

export type Report = {
  type: ReportType;
  title: string;
  subtitle: string;
  columns: string[];
  rows: (string | number)[][];
  summary: [string, string][];
  chart?: { label: string; value: number }[];
  chartFormat?: "money" | "number";
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const inr = (p: number) => formatINR(p).replace("₹", "Rs. ");

export async function buildReport(type: ReportType, year: number, includeDemo = false): Promise<Report> {
  const start = new Date(year, 0, 1);
  const end = new Date(year + 1, 0, 1);
  const demo = includeDemo ? {} : { isDemo: { $ne: true } };
  const paid = { status: "paid", isTest: { $ne: true }, ...demo };
  const note = includeDemo ? "Includes DEMO records" : "Excludes DEMO and TEST records";
  const base = { type, title: REPORT_TYPES[type], subtitle: `${year} · ${note} · Generated ${new Date().toLocaleDateString("en-IN")}` };

  switch (type) {
    case "donations": {
      const agg = await Donation.aggregate([
        { $match: { ...paid, paidAt: { $gte: start, $lt: end } } },
        { $group: { _id: { $month: "$paidAt" }, total: { $sum: "$amount" }, n: { $sum: 1 } } },
      ]);
      const rows = MONTHS.map((m, i) => {
        const r = agg.find((a) => a._id === i + 1);
        return [m, r?.n ?? 0, toRupees(r?.total ?? 0)];
      });
      const total = agg.reduce((s, a) => s + a.total, 0);
      const count = agg.reduce((s, a) => s + a.n, 0);
      return { ...base, columns: ["Month", "Donations", "Amount (Rs.)"], rows, summary: [["Total received", inr(total)], ["Number of donations", String(count)], ["Average donation", count ? inr(Math.round(total / count)) : "-"]], chart: rows.map((r) => ({ label: String(r[0]), value: Number(r[2]) })), chartFormat: "money" };
    }
    case "donations-yearly": {
      const agg = await Donation.aggregate([{ $match: paid }, { $group: { _id: { $year: "$paidAt" }, total: { $sum: "$amount" }, n: { $sum: 1 } } }, { $sort: { _id: 1 } }]);
      const rows = agg.map((a) => [a._id, a.n, toRupees(a.total)]);
      return { ...base, subtitle: `All years · ${note}`, columns: ["Year", "Donations", "Amount (Rs.)"], rows, summary: [["All-time total", inr(agg.reduce((s, a) => s + a.total, 0))]], chart: rows.map((r) => ({ label: String(r[0]), value: Number(r[2]) })), chartFormat: "money" };
    }
    case "donations-category": {
      const agg = await Donation.aggregate([{ $match: { ...paid, paidAt: { $gte: start, $lt: end } } }, { $group: { _id: "$purpose", total: { $sum: "$amount" }, n: { $sum: 1 } } }, { $sort: { total: -1 } }]);
      const rows = agg.map((a) => [String(a._id).replace(/-/g, " "), a.n, toRupees(a.total)]);
      return { ...base, columns: ["Purpose", "Donations", "Amount (Rs.)"], rows, summary: [["Total", inr(agg.reduce((s, a) => s + a.total, 0))]], chart: rows.map((r) => ({ label: String(r[0]), value: Number(r[2]) })), chartFormat: "money" };
    }
    case "projects": {
      const projects = await Project.find(demo).populate("category", "name").sort({ createdAt: -1 }).lean<{ _id: unknown; title: { en: string }; status: string; fundingGoal: number; amountReceived: number; beneficiaryCount: number; category?: { name: { en: string } } }[]>();
      const exp = await Expense.aggregate([{ $match: { status: "approved", ...demo } }, { $group: { _id: "$project", total: { $sum: "$amount" } } }]);
      const rows = projects.map((p) => {
        const e = exp.find((x) => String(x._id) === String(p._id))?.total ?? 0;
        return [p.title.en, p.category?.name.en ?? "-", p.status, toRupees(p.fundingGoal), toRupees(p.amountReceived), toRupees(e), p.beneficiaryCount ?? 0];
      });
      return { ...base, subtitle: `All projects · ${note}`, columns: ["Project", "Category", "Status", "Goal (Rs.)", "Received (Rs.)", "Expenses (Rs.)", "Beneficiaries"], rows, summary: [["Projects", String(rows.length)], ["Completed", String(projects.filter((p) => p.status === "completed").length)]], chart: rows.slice(0, 12).map((r) => ({ label: String(r[0]).slice(0, 14), value: Number(r[4]) })), chartFormat: "money" };
    }
    case "expenses": {
      const items = await Expense.find({ ...demo, date: { $gte: start, $lt: end } }).populate("project", "title").sort({ date: 1 }).lean<{ expenseId: string; title: string; category: string; amount: number; date: Date; status: string; paymentMethod: string; project?: { title: { en: string } } }[]>();
      const rows = items.map((x) => [x.expenseId, new Date(x.date).toISOString().slice(0, 10), x.title, x.category, x.project?.title.en ?? "-", x.status, toRupees(x.amount)]);
      const approved = items.filter((x) => x.status === "approved");
      const byCat = new Map<string, number>();
      approved.forEach((x) => byCat.set(x.category, (byCat.get(x.category) ?? 0) + x.amount));
      const byMonth = MONTHS.map((m, i) => ({ label: m, value: toRupees(approved.filter((x) => new Date(x.date).getMonth() === i).reduce((s, x) => s + x.amount, 0)) }));
      return { ...base, columns: ["ID", "Date", "Title", "Category", "Project", "Approval", "Amount (Rs.)"], rows, summary: [["Approved expenses", inr(approved.reduce((s, x) => s + x.amount, 0))], ["Pending approval", inr(items.filter((x) => x.status === "pending").reduce((s, x) => s + x.amount, 0))], ...[...byCat].map(([k, v]) => [`  ${k}`, inr(v)] as [string, string])], chart: byMonth, chartFormat: "money" };
    }
    case "beneficiaries": {
      // Aggregated only — no personal data in reports.
      const agg = await Beneficiary.aggregate([{ $match: demo }, { $lookup: { from: "sevacategories", localField: "category", foreignField: "_id", as: "cat" } }, { $group: { _id: { cat: { $ifNull: [{ $arrayElemAt: ["$cat.name.en", 0] }, "Uncategorised"] }, status: "$verificationStatus" }, n: { $sum: 1 } } }]);
      const assisted = await AssistanceRecord.aggregate([{ $match: { ...demo, status: "completed", date: { $gte: start, $lt: end } } }, { $group: { _id: null, n: { $sum: 1 }, total: { $sum: "$amount" }, people: { $addToSet: "$beneficiary" } } }]);
      const rows = agg.map((a) => [a._id.cat, a._id.status, a.n]).sort((a, b) => String(a[0]).localeCompare(String(b[0])));
      const cats = new Map<string, number>();
      agg.forEach((a) => cats.set(a._id.cat, (cats.get(a._id.cat) ?? 0) + a.n));
      return { ...base, columns: ["Category", "Verification", "Beneficiaries"], rows, summary: [["Total beneficiaries", String(agg.reduce((s, a) => s + a.n, 0))], [`Assistance completed in ${year}`, String(assisted[0]?.n ?? 0)], [`People assisted in ${year}`, String(assisted[0]?.people?.length ?? 0)], [`Assistance value in ${year}`, inr(assisted[0]?.total ?? 0)]], chart: [...cats].map(([label, value]) => ({ label, value })), chartFormat: "number" };
    }
    case "volunteers": {
      const vols = await Volunteer.find(demo).sort({ createdAt: -1 }).lean<{ volunteerId: string; name: string; city?: string; skills: string[]; status: string; participation: { hours?: number }[]; assignedEvents: unknown[] }[]>();
      const apps = await VolunteerApplication.aggregate([{ $match: { createdAt: { $gte: start, $lt: end } } }, { $group: { _id: "$status", n: { $sum: 1 } } }]);
      const rows = vols.map((v) => [v.volunteerId, v.name, v.city ?? "-", (v.skills || []).join(", "), v.status, v.assignedEvents?.length ?? 0, (v.participation || []).reduce((s, p) => s + (p.hours || 0), 0)]);
      return { ...base, columns: ["ID", "Name", "City", "Skills", "Status", "Events", "Hours"], rows, summary: [["Active volunteers", String(vols.filter((v) => v.status === "active").length)], ...apps.map((a) => [`Applications ${a._id} (${year})`, String(a.n)] as [string, string])], chart: apps.map((a) => ({ label: a._id, value: a.n })), chartFormat: "number" };
    }
    case "events": {
      const evs = await Event.find({ ...demo, startAt: { $gte: start, $lt: end } }).sort({ startAt: 1 }).lean<{ _id: unknown; title: { en: string }; startAt: Date; location?: string; status: string; registrationCount: number; capacity: number }[]>();
      const attended = await EventRegistration.aggregate([{ $match: { event: { $in: evs.map((e) => e._id) }, status: "attended" } }, { $group: { _id: "$event", n: { $sum: "$attendees" } } }]);
      const rows = evs.map((e) => [e.title.en, new Date(e.startAt).toISOString().slice(0, 10), e.location ?? "-", e.status, e.registrationCount, attended.find((a) => String(a._id) === String(e._id))?.n ?? 0]);
      return { ...base, columns: ["Event", "Date", "Location", "Status", "Registered", "Attended"], rows, summary: [["Events", String(evs.length)], ["Total registrations", String(evs.reduce((s, e) => s + e.registrationCount, 0))]], chart: rows.map((r) => ({ label: String(r[0]).slice(0, 14), value: Number(r[4]) })), chartFormat: "number" };
    }
    case "annual":
    case "impact": {
      const [don, exp, ast, projDone, projActive, vols, evs] = await Promise.all([
        Donation.aggregate([{ $match: { ...paid, paidAt: { $gte: start, $lt: end } } }, { $group: { _id: null, total: { $sum: "$amount" }, n: { $sum: 1 } } }]),
        Expense.aggregate([{ $match: { ...demo, status: "approved", date: { $gte: start, $lt: end } } }, { $group: { _id: "$category", total: { $sum: "$amount" } } }]),
        AssistanceRecord.aggregate([{ $match: { ...demo, status: "completed", date: { $gte: start, $lt: end } } }, { $lookup: { from: "sevacategories", localField: "category", foreignField: "_id", as: "cat" } }, { $group: { _id: { $ifNull: [{ $arrayElemAt: ["$cat.name.en", 0] }, "Other"] }, n: { $sum: 1 }, qty: { $sum: "$quantity" }, total: { $sum: "$amount" } } }]),
        Project.countDocuments({ ...demo, status: "completed" }),
        Project.countDocuments({ ...demo, status: "ongoing" }),
        Volunteer.countDocuments({ ...demo, status: "active" }),
        Event.countDocuments({ ...demo, startAt: { $gte: start, $lt: end } }),
      ]);
      const totalExp = exp.reduce((s, e) => s + e.total, 0);
      const rows: (string | number)[][] = ast.map((a) => [a._id, a.n, a.qty, toRupees(a.total)]);
      return {
        ...base,
        columns: ["Seva category", "Assistance completed", "Items / kits", "Value (Rs.)"],
        rows,
        summary: [
          ["Donations received", inr(don[0]?.total ?? 0)],
          ["Number of donations", String(don[0]?.n ?? 0)],
          ["Approved expenses", inr(totalExp)],
          ["Projects completed (all time)", String(projDone)],
          ["Projects ongoing", String(projActive)],
          ["Active volunteers", String(vols)],
          [`Events in ${year}`, String(evs)],
        ],
        chart: ast.map((a) => ({ label: String(a._id).slice(0, 14), value: a.n })),
        chartFormat: "number",
      };
    }
  }
}
