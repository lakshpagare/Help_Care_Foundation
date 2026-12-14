import { z, type ZodType } from "zod";
import type { Field, ResourceDef } from "@/features/admin/resources";
import { phoneRegex } from "./public";

const objectId = /^[a-f0-9]{24}$/;
const mediaUrl = /^(https:\/\/|\/uploads\/|\/images\/|\/api\/admin\/files\/)[^\s"'<>]+$/;

const optStr = (max = 5000) => z.string().trim().max(max).optional().or(z.null()).transform((v) => v ?? "");

function fieldSchema(f: Field): ZodType {
  const req = !!f.required;
  switch (f.type) {
    case "text":
    case "textarea":
    case "richtext":
      return req ? z.string().trim().min(1, `${f.label} is required`).max(f.type === "text" ? 300 : 20000) : optStr(20000);
    case "password":
      return z
        .string()
        .min(12, "Use at least 12 characters")
        .regex(/[a-z]/, "Add a lowercase letter")
        .regex(/[A-Z]/, "Add an uppercase letter")
        .regex(/[0-9]/, "Add a number");
    case "email":
      return req ? z.string().trim().toLowerCase().email("Invalid email") : z.union([z.string().trim().toLowerCase().email("Invalid email"), z.literal("")]).optional();
    case "tel":
      return req ? z.string().trim().regex(phoneRegex, "Invalid Indian mobile number") : z.union([z.string().trim().regex(phoneRegex, "Invalid Indian mobile number"), z.literal("")]).optional();
    case "number":
    case "money": {
      let n = z.coerce.number({ message: `${f.label} must be a number` });
      if (f.min !== undefined) n = n.min(f.min, `${f.label} must be ≥ ${f.min}`);
      if (f.max !== undefined) n = n.max(f.max);
      n = n.max(1e11);
      return req ? n : z.union([n, z.literal("").transform(() => undefined), z.null().transform(() => undefined)]).optional();
    }
    case "date":
    case "datetime": {
      const d = z.coerce.date({ message: `${f.label} is not a valid date` });
      return req ? d : z.union([d, z.literal("").transform(() => null), z.null()]).optional();
    }
    case "select": {
      const vals = (f.options ?? []).map((o) => o.value) as [string, ...string[]];
      const e = z.enum(vals, { message: `Choose a valid ${f.label.toLowerCase()}` });
      return req ? e : z.union([e, z.literal("")]).optional();
    }
    case "tags":
      return z.array(z.string().trim().min(1).max(60)).max(30).default([]);
    case "checkbox":
      return z.boolean().default(false);
    case "image":
    case "file":
      return req ? z.string().regex(mediaUrl, "Upload a file") : z.union([z.string().regex(mediaUrl, "Invalid file URL"), z.literal("")]).optional();
    case "images":
    case "files":
      return z.array(z.string().regex(mediaUrl)).max(40).default([]);
    case "relation":
      return req ? z.string().regex(objectId, `Select ${f.label.toLowerCase()}`) : z.union([z.string().regex(objectId), z.literal(""), z.null()]).optional();
    case "relations":
      return z.array(z.string().regex(objectId)).max(100).default([]);
    case "ltext":
    case "ltextarea":
    case "lrichtext": {
      const max = f.type === "ltext" ? 300 : 30000;
      const obj = z.object({
        en: req ? z.string().trim().min(1, `${f.label} (English) is required`).max(max) : z.string().trim().max(max).default(""),
        mr: z.string().trim().max(max).default(""),
      });
      return req ? obj : obj.default({ en: "", mr: "" });
    }
  }
}

/** Build the Zod schema for create or update, from the shared resource definition. */
export function resourceSchema(def: ResourceDef, mode: "create" | "update") {
  const shape: Record<string, ZodType> = {};
  for (const f of def.fields) {
    if (f.readOnly || f.hidden) continue;
    if (mode === "update" && f.createOnly) continue;
    shape[f.name] = fieldSchema(f);
  }
  const obj = z.object(shape); // unknown keys are stripped → no mass assignment
  return mode === "update" ? obj.partial() : obj;
}

/**
 * Parse an update body. Zod applies `.default()` values even inside `.partial()`, so we keep
 * only the keys the client actually sent — otherwise a status-only PATCH would silently reset
 * other fields (e.g. published → false, images → []).
 */
export function parseUpdate(def: ResourceDef, body: unknown) {
  const parsed = resourceSchema(def, "update").parse(body) as Record<string, unknown>;
  const sent = body && typeof body === "object" ? new Set(Object.keys(body as object)) : new Set<string>();
  return Object.fromEntries(Object.entries(parsed).filter(([k]) => sent.has(k)));
}

/** Fields an admin may change after creation (used for quick-action PATCHes). */
export function editableFieldNames(def: ResourceDef) {
  return def.fields.filter((f) => !f.readOnly && !f.hidden && !f.createOnly).map((f) => f.name);
}
