import { Suspense } from "react";
import { HandCoins, CalendarRange, Clock, FlaskConical } from "lucide-react";
import { requirePageAccess } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { Donation, REAL_PAID } from "@/models";
import { formatINR } from "@/lib/money";
import { PageTitle } from "@/components/admin/ui";
import { DashboardStats } from "@/components/admin/DashboardStats";
import { DonationsManager } from "@/components/admin/DonationsManager";

export const metadata = { title: "Donations" };

export default async function Page() {
  const s = await requirePageAccess("donations");
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const [all, month, pending, test] = await Promise.all([
    Donation.aggregate([{ $match: REAL_PAID }, { $group: { _id: null, t: { $sum: "$amount" }, n: { $sum: 1 } } }]),
    Donation.aggregate([{ $match: { ...REAL_PAID, paidAt: { $gte: monthStart } } }, { $group: { _id: null, t: { $sum: "$amount" }, n: { $sum: 1 } } }]),
    Donation.countDocuments({ status: "pending" }),
    Donation.countDocuments({ $or: [{ isTest: true }, { isDemo: true }] }),
  ]);
  return (
    <>
      <PageTitle title="Donations" description="Online donations are marked paid only after server-side verification. Record cash/cheque/bank donations with “New offline donation”." />
      <div className="mb-6">
        <DashboardStats items={[
          { label: "Total received (verified)", value: formatINR(all[0]?.t ?? 0), Icon: HandCoins, hint: `${all[0]?.n ?? 0} donations` },
          { label: "This month", value: formatINR(month[0]?.t ?? 0), Icon: CalendarRange, hint: `${month[0]?.n ?? 0} donations` },
          { label: "Pending confirmation", value: String(pending), Icon: Clock, href: "/admin/donations?status=pending" },
          { label: "Demo / test records (excluded)", value: String(test), Icon: FlaskConical },
        ]} />
      </div>
      <Suspense><DonationsManager canWrite={can(s.role, "donations", "write")} /></Suspense>
    </>
  );
}
