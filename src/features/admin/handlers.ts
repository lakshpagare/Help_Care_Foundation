import "server-only";
import { adminRoute, HttpError, ok, parseBody } from "@/lib/api";

async function readJson(req: Request) {
  try {
    return await req.json();
  } catch {
    throw new HttpError(400, "Invalid JSON body");
  }
}
import { can } from "@/lib/permissions";
import type { AdminSession } from "@/lib/auth";
import { clientIp } from "@/lib/rate-limit";
import { resourceSchema, editableFieldNames, parseUpdate } from "@/validations/resource";
import { audit } from "@/services/audit";
import { markDonationPaid } from "@/services/donations";
import { fileResponse, toCsv } from "@/services/csv";
import { toRupees } from "@/lib/money";
import { getResource, type ResourceDef, type ResourceKey } from "./resources";
import { SERVER_REGISTRY, buildListQuery, toStorage } from "./server";

type Doc = Record<string, unknown>;

function resolve(key: string) {
  const def = getResource(key);
  if (!def) throw new HttpError(404, "Unknown resource");
  return { def, srv: SERVER_REGISTRY[key as ResourceKey] };
}
const moduleOf = (key: string) => getResource(key)?.module ?? "settings";

/** Storage → UI: paise → rupees for money fields. */
export function toClient(def: ResourceDef, doc: Doc) {
  const out = { ...doc };
  for (const f of def.fields) if (f.type === "money" && typeof out[f.name] === "number") out[f.name] = toRupees(out[f.name] as number);
  return out;
}

export async function listResource(key: string, sp: URLSearchParams, extraFilter: Doc = {}) {
  const { def, srv } = resolve(key);
  const { filter, sort, page, limit } = buildListQuery(def, sp);
  const where = { ...filter, ...extraFilter };
  let q = srv.model.find(where).sort(sort).skip((page - 1) * limit).limit(limit);
  for (const p of srv.populate ?? []) q = q.populate(p);
  const [items, total] = await Promise.all([q.lean<Doc[]>(), srv.model.countDocuments(where)]);
  return { items: JSON.parse(JSON.stringify(items)) as Doc[], total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) };
}

/* ── Generic handlers, parameterised by resource key ── */

export const listHandler = (fixedKey?: string) =>
  adminRoute<{ resource?: string }>((p) => moduleOf(fixedKey ?? p.resource!), "read", async (req, { params }) => {
    const key = fixedKey ?? params.resource!;
    return ok(await listResource(key, new URL(req.url).searchParams));
  });

export const createHandler = (fixedKey?: string) =>
  adminRoute<{ resource?: string }>((p) => moduleOf(fixedKey ?? p.resource!), "write", async (req, { params, session }) => {
    const key = fixedKey ?? params.resource!;
    const { def, srv } = resolve(key);
    if (def.canCreate === false) throw new HttpError(405, "Records of this type cannot be created manually");
    const input = await parseBody(req, resourceSchema(def, "create"));
    let { set } = toStorage(def, input as Doc);
    if (srv.hooks?.beforeCreate) set = await srv.hooks.beforeCreate(set, session);
    const { _markPaid, ...data } = set;
    const created = await srv.model.create(data);
    if (_markPaid) await markDonationPaid(String(created._id), { provider: "manual", source: "admin" });
    await audit(session, "create", def.module, String(created._id), `${def.singular} created`, clientIp(req));
    return ok({ id: String(created._id) }, { status: 201 });
  });

export const getHandler = (fixedKey?: string) =>
  adminRoute<{ resource?: string; id: string }>((p) => moduleOf(fixedKey ?? p.resource!), "read", async (_req, { params }) => {
    const { def, srv } = resolve(fixedKey ?? params.resource!);
    let q = srv.model.findById(params.id);
    for (const p of srv.populate ?? []) q = q.populate(p);
    const doc = await q.lean<Doc>();
    if (!doc) throw new HttpError(404, "Not found");
    return ok(toClient(def, JSON.parse(JSON.stringify(doc))));
  });

async function applyUpdate(key: string, id: string, data: Doc, session: AdminSession, ip: string, action: string) {
  const { def, srv } = resolve(key);
  if (def.canEdit === false) throw new HttpError(405, "Records of this type are read-only");
  const existing = await srv.model.findById(id).lean<Doc>();
  if (!existing) throw new HttpError(404, "Not found");
  const storage = toStorage(def, data);
  const unset = storage.unset;
  let set = storage.set;
  if (srv.hooks?.beforeUpdate) set = await srv.hooks.beforeUpdate(set, existing, session);
  const { _markPaid, ...rest } = set;
  const updated = await srv.model
    .findByIdAndUpdate(id, { $set: rest, ...(Object.keys(unset).length ? { $unset: unset } : {}) }, { new: true, runValidators: true })
    .lean<Doc>();
  if (_markPaid) await markDonationPaid(id, { provider: "manual", source: "admin" });
  if (srv.hooks?.afterUpdate && updated) await srv.hooks.afterUpdate(updated, existing, session);
  await audit(session, action, def.module, id, `${def.singular} ${action}: ${Object.keys(data).join(", ")}`.slice(0, 300), ip);
  return updated;
}

export const updateHandler = (fixedKey?: string) =>
  adminRoute<{ resource?: string; id: string }>((p) => moduleOf(fixedKey ?? p.resource!), "write", async (req, { params, session }) => {
    const key = fixedKey ?? params.resource!;
    const { def } = resolve(key);
    const input = parseUpdate(def, await readJson(req));
    await applyUpdate(key, params.id, input, session, clientIp(req), "update");
    return ok({ id: params.id });
  });

/** Quick actions (approve / reject / activate…): only editable, non-createOnly fields. */
export const patchHandler = (fixedKey?: string) =>
  adminRoute<{ resource?: string; id: string }>((p) => moduleOf(fixedKey ?? p.resource!), "write", async (req, { params, session }) => {
    const key = fixedKey ?? params.resource!;
    const { def } = resolve(key);
    const allowed = new Set(editableFieldNames(def));
    const input = parseUpdate(def, await readJson(req)) as Doc;
    for (const k of Object.keys(input)) if (!allowed.has(k)) delete input[k];
    if (!Object.keys(input).length) throw new HttpError(400, "Nothing to update");
    await applyUpdate(key, params.id, input, session, clientIp(req), "status-change");
    return ok({ id: params.id });
  });

export const deleteHandler = (fixedKey?: string) =>
  adminRoute<{ resource?: string; id: string }>((p) => moduleOf(fixedKey ?? p.resource!), "delete", async (req, { params, session }) => {
    const key = fixedKey ?? params.resource!;
    const { def, srv } = resolve(key);
    if (def.canDelete === false) throw new HttpError(405, "Records of this type cannot be deleted");
    const doc = await srv.model.findById(params.id).lean<Doc>();
    if (!doc) throw new HttpError(404, "Not found");
    if (srv.hooks?.beforeDelete) await srv.hooks.beforeDelete(doc, session);
    await srv.model.deleteOne({ _id: params.id });
    if (srv.hooks?.afterDelete) await srv.hooks.afterDelete(doc);
    await audit(session, "delete", def.module, params.id, `${def.singular} deleted`, clientIp(req));
    return ok({ id: params.id });
  });

function cellValue(v: unknown, format?: string): string | number {
  if (v === null || v === undefined) return "";
  if (format === "money") return toRupees(Number(v));
  if (format === "date" || format === "datetime") return new Date(String(v)).toISOString().slice(0, format === "date" ? 10 : 16).replace("T", " ");
  if (Array.isArray(v)) return v.map((x) => cellValue(x)).join("; ");
  if (typeof v === "object") {
    const o = v as Doc;
    if ("en" in o) return String(o.en ?? "");
    if ("title" in o) return cellValue(o.title);
    if ("name" in o) return cellValue(o.name);
    return String(o._id ?? "");
  }
  return typeof v === "boolean" ? (v ? "Yes" : "No") : (v as string | number);
}

export const exportHandler = (fixedKey?: string) =>
  adminRoute<{ resource?: string }>((p) => moduleOf(fixedKey ?? p.resource!), "read", async (req, { params, session }) => {
    const key = fixedKey ?? params.resource!;
    const { def, srv } = resolve(key);
    if (!def.exportable) throw new HttpError(405, "Export not available");
    const sp = new URL(req.url).searchParams;
    const { filter, sort } = buildListQuery(def, sp);
    let q = srv.model.find(filter).sort(sort).limit(20000);
    for (const p of srv.populate ?? []) q = q.populate(p);
    const items = await q.lean<Doc[]>();
    const extra = def.fields.filter((f) => !def.columns.some((c) => c.name === f.name) && !["password", "image", "images", "files", "lrichtext", "richtext"].includes(f.type));
    const cols = [...def.columns.filter((c) => c.format !== "image"), ...extra.map((f) => ({ name: f.name, label: f.label, format: f.type === "money" ? "money" : f.type.startsWith("date") ? "date" : undefined }))];
    const csv = toCsv(cols.map((c) => c.label || c.name), items.map((it) => cols.map((c) => cellValue(it[c.name], c.format))));
    await audit(session, "export", def.module, undefined, `${def.label} exported (${items.length} rows)`, clientIp(req));
    return fileResponse(csv, `${key}-${new Date().toISOString().slice(0, 10)}.csv`, "text/csv; charset=utf-8");
  });

/** id/label options for relation pickers. Requires read permission on the *target* module. */
export const optionsHandler = () =>
  adminRoute<{ resource: string }>(() => "dashboard", "read", async (req, { params, session }) => {
    const { def, srv } = resolve(params.resource);
    if (!can(session.role, def.module, "read")) throw new HttpError(403, "Not permitted");
    const q = new URL(req.url).searchParams.get("q")?.trim();
    const { filter } = buildListQuery(def, new URLSearchParams(q ? { q } : {}));
    const rows = await srv.model.find(filter).sort({ createdAt: -1 }).limit(200).lean<Doc[]>();
    const label = (r: Doc) => {
      const v = def.labelField.split(".").reduce<unknown>((o, k) => (o as Doc)?.[k], r);
      const idField = ["beneficiaryId", "donationId", "volunteerId"].find((k) => r[k]);
      return `${v ?? r._id}${idField ? ` (${r[idField]})` : ""}`;
    };
    return ok(rows.map((r) => ({ value: String(r._id), label: label(r) })));
  });
