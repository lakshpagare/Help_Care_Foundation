import { Suspense } from "react";
import { requirePageAccess } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { PageTitle } from "@/components/admin/ui";
import { TabbedResources } from "@/components/admin/TabbedResources";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { getSettings } from "@/services/settings";
import { features } from "@/lib/env";

export const metadata = { title: "Settings" };

export default async function Page() {
  const s = await requirePageAccess("settings");
  const settings = await getSettings();
  const integrations = { Razorpay: features.razorpay(), "Razorpay webhook": !!process.env.RAZORPAY_WEBHOOK_SECRET, Cloudinary: features.cloudinary(), Email: features.email(), "Test payments": features.testPayments() };
  const tabs = [
    { key: "organisation", label: "Organisation", canWrite: false, canDelete: false, content: <SettingsForm initial={settings} canWrite={can(s.role, "settings", "write")} integrations={integrations} /> },
    ...(can(s.role, "messages", "read") ? [
      { key: "messages", label: "Contact messages", resource: "messages", canWrite: can(s.role, "messages", "write"), canDelete: can(s.role, "messages", "delete") },
      { key: "subscribers", label: "Newsletter", resource: "subscribers", canWrite: can(s.role, "messages", "write"), canDelete: can(s.role, "messages", "delete") },
    ] : []),
    ...(can(s.role, "audit", "read") ? [{ key: "audit", label: "Audit log", resource: "audit", canWrite: false, canDelete: false }] : []),
  ];
  return (
    <>
      <PageTitle title="Settings" description="Organisation details, contact & social links, legal/80G status, bank details, impact metrics, annual reports and footer." />
      <Suspense><TabbedResources tabs={tabs} /></Suspense>
    </>
  );
}
