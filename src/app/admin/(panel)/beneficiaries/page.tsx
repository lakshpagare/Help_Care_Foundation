import { ResourcePage } from "@/components/admin/ResourcePage";
export const metadata = { title: "Beneficiaries" };
export default function Page() {
  return <ResourcePage resource="beneficiaries" description="Private records — never shown on the public website. Collect documents only where necessary." />;
}
