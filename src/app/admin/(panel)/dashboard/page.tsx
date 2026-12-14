import Link from "next/link";
import { CalendarDays, FolderKanban, FolderOpen, HandCoins, HandHeart, Plus, Receipt, Users, Wallet } from "lucide-react";
import { requirePageAccess } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { AuditLog, Beneficiary, Donation, Event, Expense, Project, REAL_PAID, Volunteer } from "@/models";
import { formatINR, toRupees } from "@/lib/money";
import { DashboardStats } from "@/components/admin/DashboardStats";
import { ChartCard } from "@/components/admin/ChartCard";
import { PageTitle, Badge } from "@/components/admin/ui";

export const metadata = { title: "Dashboard" };
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const s = await requirePageAccess("dashboard");
  const { denied } = await searchParams;
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const yearAgo = new Date(now.getFullYear(), now.getMonth() - 11, 1);
  const real = { isDemo: { $ne: true } };
  const seeFinance = can(s.role, "donations", "read");

  const [donAll, donMonth, projects, active, beneficiaries, volunteers, events, expenses, monthly, byPurpose, recentDon, recentProj, activity, demoCount] = await Promise.all([
    seeFinance ? Donation.aggregate([{ $match: REAL_PAID }, { $group: { _id: null, t: { $sum: "$amount" } } }]) : [],
    seeFinance ? Donation.aggregate([{ $match: { ...REAL_PAID, paidAt: { $gte: monthStart } } }, { $group: { _id: null, t: { $sum: "$amount" } } }]) : [],
    Project.countDocuments(real), Project.countDocuments({ ...real, status: "ongoing" }),
    can(s.role, "beneficiaries", "read") ? Beneficiary.countDocuments(real) : null,
    Volunteer.countDocuments({ ...real, status: "active" }), Event.countDocuments(real),
    can(s.role, "expenses", "read") ? Expense.aggregate([{ $match: { ...real, status: "approved" } }, { $group: { _id: null, t: { $sum: "$amount" } } }]) : [],
    seeFinance ? Donation.aggregate([{ $match: { ...REAL_PAID, paidAt: { $gte: yearAgo } } }, { $group: { _id: { y: { $year: "$paidAt" }, m: { $month: "$paidAt" } }, t: { $sum: "$amount" } } }]) : [],
    seeFinance ? Donation.aggregate([{ $match: REAL_PAID }, { $group: { _id: "$purpose", t: { $sum: "$amount" } } }, { $sort: { t: -1 } }]) : [],
    seeFinance ? Donation.find({ status: { $in: ["paid", "pending"] } }).sort({ createdAt: -1 }).limit(6).select("donationId donorName amount status purpose isTest isDemo createdAt").lean() : [],
    Project.find({}).sort({ updatedAt: -1 }).limit(5).select("title status updatedAt isDemo").lean(),
    AuditLog.find(can(s.role, "audit", "read") ? {} : { user: s.sub }).sort({ createdAt: -1 }).limit(8).lean(),
    Project.countDocuments({ isDemo: true }),
  ]);

  const months = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(yearAgo.getFullYear(), yearAgo.getMonth() + i, 1);
    const r = (monthly as { _id: { y: number; m: number }; t: number }[]).find((x) => x._id.y === d.getFullYear() && x._id.m === d.getMonth() + 1);
    return { label: MONTHS[d.getMonth()], value: toRupees(r?.t ?? 0) };
  });

  const stats = [
    ...(seeFinance ? [{ label: "Total donations (verified)", value: formatINR(donAll[0]?.t ?? 0), Icon: HandCoins, href: "/admin/donations" }] : []),
    ...(seeFinance ? [{ label: "This month's donations", value: formatINR(donMonth[0]?.t ?? 0), Icon: Wallet, href: "/admin/donations" }] : []),
    { label: "Total projects", value: String(projects), Icon: FolderKanban, href: "/admin/projects" },
    { label: "Active projects", value: String(active), Icon: FolderOpen, href: "/admin/projects?status=ongoing" },
    ...(beneficiaries !== null ? [{ label: "Beneficiaries", value: String(beneficiaries), Icon: Users, href: "/admin/beneficiaries" }] : []),
    { label: "Active volunteers", value: String(volunteers), Icon: HandHeart, href: "/admin/volunteers?tab=volunteers" },
    { label: "Events", value: String(events), Icon: CalendarDays, href: "/admin/events" },
    ...((expenses as unknown[]).length || can(s.role, "expenses", "read") ? [{ label: "Approved expenses", value: formatINR((expenses as { t: number }[])[0]?.t ?? 0), Icon: Receipt, href: "/admin/expenses" }] : []),
  ];

  const quick = [
    can(s.role, "projects", "write") && { href: "/admin/projects", label: "New project" },
    can(s.role, "events", "write") && { href: "/admin/events", label: "New event" },
    can(s.role, "donations", "write") && { href: "/admin/donations", label: "Record offline donation" },
    can(s.role, "gallery", "write") && { href: "/admin/gallery", label: "Upload photos" },
    can(s.role, "expenses", "write") && { href: "/admin/expenses", label: "Add expense" },
    can(s.role, "reports", "read") && { href: "/admin/reports", label: "Generate report" },
  ].filter(Boolean) as { href: string; label: string }[];

  return (
    <>
      <PageTitle title={`Namaste, ${s.name.split(" ")[0]}`} description="Figures exclude DEMO and TEST records." />
      {denied && <p className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200">Your role does not have access to “{denied}”.</p>}
      {demoCount > 0 && <p className="mb-4 rounded-xl bg-gold-100 px-4 py-3 text-sm text-amber-900 ring-1 ring-gold/30">The database contains DEMO records from the seed script. They are labelled on the website and excluded from all totals. Delete or replace them before launch.</p>}
      <DashboardStats items={stats} />

      {quick.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-2">
          {quick.map((q) => <Link key={q.label} href={q.href} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-white px-4 text-sm font-semibold text-forest ring-1 ring-line hover:bg-cream"><Plus className="h-4 w-4" />{q.label}</Link>)}
        </div>
      )}

      {seeFinance && (
        <div className="mt-6 grid gap-6 xl:grid-cols-3">
          <div className="xl:col-span-2"><ChartCard title="Monthly donations (last 12 months)" data={months} format={(n) => "₹" + n.toLocaleString("en-IN")} /></div>
          <ChartCard title="Donations by purpose" color="#D6AE53" data={(byPurpose as { _id: string; t: number }[]).map((p) => ({ label: p._id, value: toRupees(p.t) }))} format={(n) => "₹" + n.toLocaleString("en-IN")} />
        </div>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        {seeFinance && (
          <section className="card overflow-hidden xl:col-span-1">
            <h2 className="border-b border-line px-5 py-4 font-semibold text-forest">Recent donations</h2>
            <ul className="divide-y divide-line">
              {(recentDon as { _id: unknown; donationId: string; donorName: string; amount: number; status: string; isTest?: boolean; isDemo?: boolean }[]).map((d) => (
                <li key={String(d._id)} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                  <span className="min-w-0"><span className="block truncate font-medium">{d.donorName}</span><span className="text-xs text-muted">{d.donationId}{d.isTest ? " · TEST" : d.isDemo ? " · DEMO" : ""}</span></span>
                  <span className="text-right"><span className="block font-semibold">{formatINR(d.amount)}</span><Badge value={d.status} /></span>
                </li>
              ))}
              {!recentDon.length && <li className="px-5 py-8 text-center text-sm text-muted">No donations yet.</li>}
            </ul>
          </section>
        )}
        <section className="card overflow-hidden">
          <h2 className="border-b border-line px-5 py-4 font-semibold text-forest">Recent projects</h2>
          <ul className="divide-y divide-line">
            {(recentProj as { _id: unknown; title: { en: string }; status: string; isDemo?: boolean }[]).map((p) => (
              <li key={String(p._id)} className="flex items-center justify-between gap-3 px-5 py-3 text-sm"><span className="truncate">{p.title.en}{p.isDemo && <span className="ml-1 text-[10px] font-bold text-amber-700">DEMO</span>}</span><Badge value={p.status} /></li>
            ))}
            {!recentProj.length && <li className="px-5 py-8 text-center text-sm text-muted">No projects yet.</li>}
          </ul>
        </section>
        <section className="card overflow-hidden">
          <h2 className="border-b border-line px-5 py-4 font-semibold text-forest">Recent activity</h2>
          <ul className="divide-y divide-line">
            {(activity as { _id: unknown; userEmail?: string; action: string; module: string; summary?: string; createdAt: Date }[]).map((a) => (
              <li key={String(a._id)} className="px-5 py-3 text-sm">
                <p className="truncate"><span className="font-medium">{a.userEmail ?? "system"}</span> · <span className="text-muted">{a.summary ?? `${a.action} ${a.module}`}</span></p>
                <p className="text-xs text-muted">{new Date(a.createdAt).toLocaleString("en-IN")}</p>
              </li>
            ))}
            {!activity.length && <li className="px-5 py-8 text-center text-sm text-muted">No activity yet.</li>}
          </ul>
        </section>
      </div>
    </>
  );
}
