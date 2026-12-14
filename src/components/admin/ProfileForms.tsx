"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Save } from "lucide-react";
import { api } from "@/hooks/useApi";
import { Toast } from "./ui";

export function ProfileForms({ name: n0, phone: p0 }: { name: string; phone: string }) {
  const router = useRouter();
  const [name, setName] = useState(n0);
  const [phone, setPhone] = useState(p0);
  const [cur, setCur] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [toast, setToast] = useState<{ m: string; t: "success" | "error" } | null>(null);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await api("/api/auth/profile", { method: "PUT", json: { name, phone } });
    setToast(r.ok ? { m: "Profile saved", t: "success" } : { m: r.error, t: "error" });
    if (r.ok) router.refresh();
  };
  const changePw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pw !== pw2) return setToast({ m: "New passwords do not match", t: "error" });
    const r = await api<unknown>("/api/auth/password", { method: "POST", json: { currentPassword: cur, newPassword: pw } });
    if (r.ok) { setCur(""); setPw(""); setPw2(""); setToast({ m: "Password changed. Other sessions were signed out.", t: "success" }); }
    else setToast({ m: r.details && typeof r.details === "object" ? Object.values(r.details as Record<string, string[]>).flat()[0] ?? r.error : r.error, t: "error" });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <form onSubmit={saveProfile} className="card space-y-4 p-6">
        <h2 className="font-semibold text-forest">Profile</h2>
        <div><label className="label" htmlFor="p-name">Name</label><input id="p-name" className="input" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} /></div>
        <div><label className="label" htmlFor="p-phone">Phone</label><input id="p-phone" className="input" value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
        <button className="btn-primary"><Save className="h-4 w-4" />Save</button>
      </form>
      <form onSubmit={changePw} className="card space-y-4 p-6">
        <h2 className="font-semibold text-forest">Change password</h2>
        <div><label className="label" htmlFor="p-cur">Current password</label><input id="p-cur" type="password" autoComplete="current-password" className="input" value={cur} onChange={(e) => setCur(e.target.value)} required /></div>
        <div><label className="label" htmlFor="p-new">New password</label><input id="p-new" type="password" autoComplete="new-password" className="input" value={pw} onChange={(e) => setPw(e.target.value)} required minLength={12} /><p className="mt-1 text-xs text-muted">12+ characters with upper and lower case letters and a number.</p></div>
        <div><label className="label" htmlFor="p-new2">Confirm new password</label><input id="p-new2" type="password" autoComplete="new-password" className="input" value={pw2} onChange={(e) => setPw2(e.target.value)} required /></div>
        <button className="btn-primary"><KeyRound className="h-4 w-4" />Change password</button>
      </form>
      {toast && <Toast message={toast.m} tone={toast.t} onDone={() => setToast(null)} />}
    </div>
  );
}
