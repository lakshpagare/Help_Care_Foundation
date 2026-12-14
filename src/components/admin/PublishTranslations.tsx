"use client";
import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { api } from "@/hooks/useApi";
import { Toast } from "./ui";

export function PublishTranslations() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  return (
    <>
      <button className="btn-outline min-h-10" disabled={busy} onClick={async () => { setBusy(true); const r = await api("/api/admin/translations/revalidate", { method: "POST" }); setBusy(false); setMsg(r.ok ? "Published to website" : r.error); }}>
        <RefreshCw className={busy ? "h-4 w-4 animate-spin" : "h-4 w-4"} />Publish changes
      </button>
      {msg && <Toast message={msg} onDone={() => setMsg("")} />}
    </>
  );
}
