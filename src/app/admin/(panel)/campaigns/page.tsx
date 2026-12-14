import { ResourcePage } from "@/components/admin/ResourcePage";
export const metadata = { title: "Campaigns" };
export default function Page() {
  return <ResourcePage resource="campaigns" description="Fundraising campaigns. 'Raised' counts verified, non-demo donations only." />;
}
