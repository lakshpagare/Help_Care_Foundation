"use client";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Tabs } from "./ui";
import { ResourceManager } from "./ResourceManager";
import type { ReactNode } from "react";

export type Tab = { key: string; label: string; resource?: string; canWrite: boolean; canDelete: boolean; content?: ReactNode };

export function TabbedResources({ tabs }: { tabs: Tab[] }) {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const active = tabs.find((t) => t.key === sp.get("tab"))?.key ?? tabs[0].key;
  const tab = tabs.find((t) => t.key === active)!;
  return (
    <>
      <Tabs tabs={tabs} active={active} onChange={(k) => router.replace(`${pathname}?tab=${k}`, { scroll: false })} />
      {tab.content ?? <ResourceManager key={tab.key} resource={tab.resource!} canWrite={tab.canWrite} canDelete={tab.canDelete} />}
    </>
  );
}
