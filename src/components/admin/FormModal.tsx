"use client";
import { useEffect, useMemo, useState } from "react";
import { Controller, useForm, type FieldValues, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Save } from "lucide-react";
import type { Field, ResourceDef } from "@/features/admin/resources";
import { resourceSchema } from "@/validations/resource";
import { api } from "@/hooks/useApi";
import { Modal } from "./ui";
import { ImageUploader } from "./ImageUploader";
import { RichTextEditor } from "./RichTextEditor";
import { cn } from "@/lib/utils";

type Doc = Record<string, unknown>;

/* Relation select with lazily fetched options (cached per resource) */
const optionCache = new Map<string, Promise<{ value: string; label: string }[]>>();
function useOptions(resource?: string) {
  const [opts, setOpts] = useState<{ value: string; label: string }[]>([]);
  useEffect(() => {
    if (!resource) return;
    if (!optionCache.has(resource)) optionCache.set(resource, api<{ value: string; label: string }[]>(`/api/admin/options/${resource}`).then((r) => (r.ok ? r.data : [])));
    let alive = true;
    optionCache.get(resource)!.then((o) => alive && setOpts(o));
    return () => { alive = false; };
  }, [resource]);
  return opts;
}

function RelationSelect({ field, value, onChange, multiple, disabled }: { field: Field; value: string | string[]; onChange: (v: string | string[]) => void; multiple?: boolean; disabled?: boolean }) {
  const opts = useOptions(field.relation);
  if (multiple) {
    const arr = Array.isArray(value) ? value : [];
    return (
      <div className="max-h-44 space-y-1 overflow-y-auto rounded-xl border border-line p-2">
        {opts.length === 0 && <p className="p-2 text-sm text-muted">No options available</p>}
        {opts.map((o) => (
          <label key={o.value} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-cream">
            <input type="checkbox" className="h-4 w-4 accent-forest" disabled={disabled} checked={arr.includes(o.value)} onChange={(e) => onChange(e.target.checked ? [...arr, o.value] : arr.filter((x) => x !== o.value))} />{o.label}
          </label>
        ))}
      </div>
    );
  }
  return (
    <select className="input" value={(value as string) || ""} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
      <option value="">— None —</option>
      {opts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

const toInputDate = (v: unknown, withTime: boolean) => {
  if (!v) return "";
  const d = new Date(String(v));
  if (isNaN(d.getTime())) return "";
  const off = d.getTimezoneOffset() * 60000;
  const iso = new Date(d.getTime() - off).toISOString();
  return withTime ? iso.slice(0, 16) : iso.slice(0, 10);
};

/** API document → form values */
function normalize(def: ResourceDef, doc: Doc | null) {
  const out: Doc = {};
  for (const f of def.fields) {
    const v = doc?.[f.name];
    switch (f.type) {
      case "ltext": case "ltextarea": case "lrichtext": out[f.name] = { en: (v as Doc)?.en ?? "", mr: (v as Doc)?.mr ?? "" }; break;
      case "relation": out[f.name] = v && typeof v === "object" ? String((v as Doc)._id) : (v as string) ?? ""; break;
      case "relations": out[f.name] = Array.isArray(v) ? v.map((x) => (x && typeof x === "object" ? String((x as Doc)._id) : String(x))) : []; break;
      case "date": out[f.name] = toInputDate(v, false); break;
      case "datetime": out[f.name] = toInputDate(v, true); break;
      case "checkbox": out[f.name] = doc ? !!v : (f.default as boolean) ?? false; break;
      case "tags": case "images": case "files": out[f.name] = Array.isArray(v) ? v : []; break;
      case "number": case "money": out[f.name] = v ?? ""; break;
      default: out[f.name] = v ?? (doc ? "" : (f.default as string) ?? "");
    }
  }
  return out;
}

function ReadOnlyValue({ f, v }: { f: Field; v: unknown }) {
  if (f.type === "files" || f.type === "images") return <ImageUploader value={(v as string[]) || []} onChange={() => {}} multiple disabled />;
  if (Array.isArray(v)) return <p className="text-sm">{v.join(", ") || "—"}</p>;
  if (f.type === "relation" && v && typeof v === "object") return <p className="text-sm">{((v as Doc).title as Doc)?.en as string ?? String((v as Doc).name ?? "")}</p>;
  return <p className="whitespace-pre-wrap rounded-xl bg-cream/60 px-4 py-2.5 text-sm">{v === undefined || v === null || v === "" ? "—" : String(v)}</p>;
}

export function FormModal({ def, id, open, onClose, onSaved }: { def: ResourceDef; id: string | null; open: boolean; onClose: () => void; onSaved: (msg: string) => void }) {
  const mode = id ? "update" : "create";
  const schema = useMemo(() => resourceSchema(def, mode), [def, mode]);
  const [doc, setDoc] = useState<Doc | null>(null);
  const [loading, setLoading] = useState(!!id);
  const [err, setErr] = useState("");
  const { register, control, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm<FieldValues>({
    resolver: zodResolver(schema as never) as unknown as Resolver<FieldValues>,
    defaultValues: normalize(def, null),
  });

  // The parent remounts this component for every open, so only the async load lives here.
  useEffect(() => {
    if (!open || !id) return;
    let alive = true;
    api<Doc>(`/api/admin/${def.key}/${id}`).then((r) => {
      if (!alive) return;
      setLoading(false);
      if (r.ok) { setDoc(r.data); reset(normalize(def, r.data)); } else setErr(r.error);
    });
    return () => { alive = false; };
  }, [open, id, def, reset]);

  const onSubmit = handleSubmit(async (values) => {
    setErr("");
    const r = await api(id ? `/api/admin/${def.key}/${id}` : `/api/admin/${def.key}`, { method: id ? "PUT" : "POST", json: values });
    if (!r.ok) {
      setErr(r.error);
      if (r.details && typeof r.details === "object") for (const [k, v] of Object.entries(r.details as Record<string, string[]>)) if (Array.isArray(v)) setError(k, { message: v[0] });
      return;
    }
    optionCache.delete(def.key);
    onSaved(id ? `${def.singular} updated` : `${def.singular} created`);
  });

  const fieldErr = (name: string) => {
    const parts = name.split(".");
    let e: unknown = errors;
    for (const p of parts) e = (e as Record<string, unknown>)?.[p];
    return (e as { message?: string })?.message;
  };

  const visible = def.fields.filter((f) => !f.hidden && !(mode === "update" && f.createOnly && !f.readOnly) && !(mode === "create" && f.readOnly));
  const createOnlyShown = mode === "update" ? def.fields.filter((f) => f.createOnly && f.type !== "password") : [];

  const renderField = (f: Field) => {
    const idAttr = `f-${f.name}`;
    if (f.readOnly) return <ReadOnlyValue f={f} v={doc?.[f.name]} />;
    switch (f.type) {
      case "textarea": return <textarea id={idAttr} rows={4} className="input py-3" {...register(f.name)} />;
      case "richtext": return <Controller control={control} name={f.name} render={({ field }) => <RichTextEditor id={idAttr} value={field.value ?? ""} onChange={field.onChange} />} />;
      case "number": case "money": return <input id={idAttr} type="number" step={f.type === "money" ? "0.01" : "1"} min={f.min} className="input" {...register(f.name)} />;
      case "date": return <input id={idAttr} type="date" className="input" {...register(f.name)} />;
      case "datetime": return <input id={idAttr} type="datetime-local" className="input" {...register(f.name)} />;
      case "select": return <select id={idAttr} className="input" {...register(f.name)}><option value="">—</option>{f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>;
      case "checkbox": return <label className="flex min-h-11 items-center gap-3"><input id={idAttr} type="checkbox" className="h-5 w-5 accent-forest" {...register(f.name)} /><span className="text-sm">{f.label}</span></label>;
      case "tags": return <Controller control={control} name={f.name} render={({ field }) => (
        <input id={idAttr} className="input" placeholder="Comma separated" defaultValue={(field.value || []).join(", ")} onBlur={(e) => field.onChange(e.target.value.split(",").map((s) => s.trim()).filter(Boolean))} />
      )} />;
      case "image": case "file": return <Controller control={control} name={f.name} render={({ field }) => <ImageUploader value={field.value} onChange={field.onChange} folder={f.folder} kind={f.type === "file" ? (f.privateUpload ? "document" : "media") : "image"} privateUpload={f.privateUpload} />} />;
      case "images": case "files": return <Controller control={control} name={f.name} render={({ field }) => <ImageUploader value={field.value} onChange={field.onChange} multiple folder={f.folder} kind={f.type === "files" ? "document" : "image"} privateUpload={f.privateUpload} />} />;
      case "relation": return <Controller control={control} name={f.name} render={({ field }) => <RelationSelect field={f} value={field.value} onChange={field.onChange} />} />;
      case "relations": return <Controller control={control} name={f.name} render={({ field }) => <RelationSelect field={f} value={field.value} onChange={field.onChange} multiple />} />;
      case "ltext": case "ltextarea": return (
        <div className="grid gap-2 sm:grid-cols-2">
          {(["en", "mr"] as const).map((l) => (
            <div key={l}>
              <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted">{l === "en" ? "English" : "मराठी"}</span>
              {f.type === "ltext" ? <input lang={l} className="input" {...register(`${f.name}.${l}`)} /> : <textarea lang={l} rows={3} className="input py-3" {...register(`${f.name}.${l}`)} />}
              {fieldErr(`${f.name}.${l}`) && <p className="field-error">{fieldErr(`${f.name}.${l}`)}</p>}
            </div>
          ))}
        </div>
      );
      case "lrichtext": return (
        <div className="grid gap-3 lg:grid-cols-2">
          {(["en", "mr"] as const).map((l) => (
            <div key={l}>
              <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted">{l === "en" ? "English" : "मराठी"}</span>
              <Controller control={control} name={`${f.name}.${l}`} render={({ field }) => <RichTextEditor lang={l} value={field.value ?? ""} onChange={field.onChange} rows={6} />} />
            </div>
          ))}
        </div>
      );
      case "password": return <input id={idAttr} type="password" autoComplete="new-password" className="input" {...register(f.name)} />;
      default: return <input id={idAttr} type={f.type === "email" ? "email" : f.type === "tel" ? "tel" : "text"} className="input" {...register(f.name)} />;
    }
  };

  const readOnlyAll = def.fields.every((f) => f.readOnly || f.type === "select") && mode === "update";

  return (
    <Modal open={open} onClose={onClose} wide title={id ? (readOnlyAll ? `${def.singular} details` : `Edit ${def.singular.toLowerCase()}`) : `New ${def.singular.toLowerCase()}`}
      footer={<>
        <button type="button" onClick={onClose} className="btn-outline">Cancel</button>
        <button type="submit" form="resource-form" disabled={isSubmitting || loading} className="btn-primary">{isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}Save</button>
      </>}>
      {loading ? <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="skeleton h-12" />)}</div> : (
        <form id="resource-form" onSubmit={onSubmit} noValidate className="space-y-5">
          {err && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800 ring-1 ring-red-200">{err}</p>}
          {createOnlyShown.length > 0 && doc && (
            <dl className="grid gap-3 rounded-2xl bg-cream/60 p-4 text-sm sm:grid-cols-3">
              {createOnlyShown.map((f) => <div key={f.name}><dt className="text-xs text-muted">{f.label}</dt><dd className="font-medium">{f.type === "money" ? `₹${Number(doc[f.name] ?? 0).toLocaleString("en-IN")}` : f.type === "relation" ? String(((doc[f.name] as Doc)?.title as Doc)?.en ?? "—") : String(doc[f.name] ?? "—")}</dd></div>)}
            </dl>
          )}
          <div className="grid gap-5 sm:grid-cols-2">
            {visible.map((f) => (
              <div key={f.name} className={cn((f.full || ["ltext", "ltextarea", "lrichtext", "images", "files", "richtext"].includes(f.type)) && "sm:col-span-2")}>
                {f.type !== "checkbox" && <label htmlFor={`f-${f.name}`} className="label">{f.label}{f.required && !f.readOnly && <span className="text-red-700"> *</span>}</label>}
                {renderField(f)}
                {f.help && <p className="mt-1.5 text-xs text-muted">{f.help}</p>}
                {!["ltext", "ltextarea"].includes(f.type) && fieldErr(f.name) && <p className="field-error">{fieldErr(f.name)}</p>}
              </div>
            ))}
          </div>
        </form>
      )}
    </Modal>
  );
}
