"use client";
import { useEffect, useState } from "react";
import { ExternalLink, Loader2, Save } from "lucide-react";
import type { CmsPage } from "@/features/cms/pages";
import { api } from "@/hooks/useApi";
import { ImageUploader } from "./ImageUploader";
import { Tabs, Toast } from "./ui";

type L = { en?: string; mr?: string };
type Content = { sections: Record<string, Record<string, L | string>>; seo: { title?: L; description?: L; ogImage?: string } };

export function CmsEditor({ pages, canWrite }: { pages: CmsPage[]; canWrite: boolean }) {
  const [key, setKey] = useState(pages[0].key);
  const page = pages.find((p) => p.key === key)!;
  const [loaded, setLoaded] = useState<{ key: string; content: Content } | null>(null);
  const c = loaded?.key === key ? loaded.content : null;
  const setC = (fn: (x: Content | null) => Content | null) => setLoaded((l) => (l ? { key: l.key, content: fn(l.content) as Content } : l));
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ m: string; t: "success" | "error" } | null>(null);
  const [errs, setErrs] = useState<string>("");

  useEffect(() => {
    let alive = true;
    api<Content>(`/api/admin/pages/${key}`).then((r) => alive && r.ok && setLoaded({ key, content: { sections: r.data.sections ?? {}, seo: r.data.seo ?? {} } }));
    return () => { alive = false; };
  }, [key]);

  const setField = (sec: string, f: string, v: L | string) => setC((x) => x && { ...x, sections: { ...x.sections, [sec]: { ...(x.sections[sec] ?? {}), [f]: v } } });
  const setSeo = (f: "title" | "description", l: "en" | "mr", v: string) => setC((x) => x && { ...x, seo: { ...x.seo, [f]: { ...(x.seo[f] ?? {}), [l]: v } } });

  const save = async () => {
    if (!c) return;
    setBusy(true); setErrs("");
    const r = await api(`/api/admin/pages/${key}`, { method: "PUT", json: c });
    setBusy(false);
    if (r.ok) setToast({ m: "Saved and published", t: "success" });
    else { setToast({ m: r.error, t: "error" }); setErrs(JSON.stringify(r.details ?? "")); }
  };

  return (
    <>
      <Tabs tabs={pages.map((p) => ({ key: p.key, label: p.label }))} active={key} onChange={setKey} />
      {!c ? <div className="card skeleton h-96" /> : (
        <div className="space-y-6">
          {page.sections.map((sec) => (
            <section key={sec.key} className="card p-5 sm:p-6">
              <h2 className="mb-5 font-semibold text-forest">{sec.label}</h2>
              <div className="space-y-5">
                {sec.fields.map((f) => {
                  const v = c.sections[sec.key]?.[f.name];
                  if (f.type === "image") return (
                    <div key={f.name}><span className="label">{f.label}</span><ImageUploader value={(v as string) || ""} onChange={(u) => setField(sec.key, f.name, u as string)} folder="pages" disabled={!canWrite} /></div>
                  );
                  const lv = (v as L) || {};
                  return (
                    <div key={f.name}>
                      <span className="label">{f.label}</span>
                      <div className="grid gap-3 lg:grid-cols-2">
                        {(["en", "mr"] as const).map((l) => (
                          <div key={l}>
                            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted">{l === "en" ? "English" : "मराठी"}</span>
                            {f.type === "ltext" ? (
                              <input lang={l} disabled={!canWrite} className="input" value={lv[l] ?? ""} onChange={(e) => setField(sec.key, f.name, { ...lv, [l]: e.target.value })} />
                            ) : (
                              <textarea lang={l} disabled={!canWrite} rows={f.type === "llines" ? 6 : 4} className="input py-3" value={lv[l] ?? ""} onChange={(e) => setField(sec.key, f.name, { ...lv, [l]: e.target.value })} />
                            )}
                          </div>
                        ))}
                      </div>
                      {f.help && <p className="mt-1.5 text-xs text-muted">{f.help}</p>}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
          <section className="card p-5 sm:p-6">
            <h2 className="mb-5 font-semibold text-forest">SEO</h2>
            {(["title", "description"] as const).map((f) => (
              <div key={f} className="mb-4 grid gap-3 lg:grid-cols-2">
                {(["en", "mr"] as const).map((l) => (
                  <div key={l}><span className="label capitalize">{f} ({l === "en" ? "English" : "मराठी"})</span>
                    <input disabled={!canWrite} className="input" value={c.seo[f]?.[l] ?? ""} onChange={(e) => setSeo(f, l, e.target.value)} />
                  </div>
                ))}
              </div>
            ))}
          </section>
          {errs && <p className="text-xs text-red-700">{errs}</p>}
          <div className="sticky bottom-4 z-10 flex justify-end gap-2">
            <a href={`/en${page.path === "/" ? "" : page.path}`} target="_blank" className="btn-outline bg-white"><ExternalLink className="h-4 w-4" />Preview</a>
            {canWrite && <button onClick={save} disabled={busy} className="btn-primary shadow-lift">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}Save & publish</button>}
          </div>
        </div>
      )}
      {toast && <Toast message={toast.m} tone={toast.t} onDone={() => setToast(null)} />}
    </>
  );
}
