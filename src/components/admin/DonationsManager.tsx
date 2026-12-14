"use client";
import { FileDown } from "lucide-react";
import { ResourceManager } from "./ResourceManager";

export function DonationsManager({ canWrite }: { canWrite: boolean }) {
  return (
    <ResourceManager
      resource="donations"
      canWrite={canWrite}
      canDelete={false}
      extraActions={(row) =>
        row.status === "paid" ? (
          <a href={`/api/donations/${encodeURIComponent(String(row.donationId))}/receipt`} title="Download receipt" aria-label="Download receipt" className="grid h-8 w-8 place-items-center rounded-lg text-forest ring-1 ring-line hover:bg-cream">
            <FileDown className="h-4 w-4" />
          </a>
        ) : null
      }
    />
  );
}
