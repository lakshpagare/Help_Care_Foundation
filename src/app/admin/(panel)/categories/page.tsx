import { ResourcePage } from "@/components/admin/ResourcePage";
export const metadata = { title: "Seva Categories" };
export default function Page() {
  return <ResourcePage resource="categories" description="Add, edit, activate/deactivate and reorder seva categories (lower order shows first)." />;
}
