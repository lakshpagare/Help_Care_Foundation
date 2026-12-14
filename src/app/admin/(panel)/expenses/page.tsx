import { ResourcePage } from "@/components/admin/ResourcePage";
export const metadata = { title: "Expenses" };
export default function Page() {
  return <ResourcePage resource="expenses" description="Record expenses with invoices. Only approved expenses appear in reports and project pages." />;
}
