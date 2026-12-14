import { ResourcePage } from "@/components/admin/ResourcePage";
export const metadata = { title: "Projects" };
export default function Page() {
  return <ResourcePage resource="projects" description="Create and manage projects, funding goals, galleries and status." />;
}
