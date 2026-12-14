import "server-only";
import type { Model } from "mongoose";
import {
  AssistanceRecord, AuditLog, Beneficiary, Campaign, ContactMessage, Donation, Event, EventRegistration, Expense,
  Gallery, HelpRequest, Project, SevaCategory, Subscriber, Translation, User, Volunteer, VolunteerApplication, nextId,
} from "@/models";
import { HttpError } from "@/lib/api";
import { hashPassword, type AdminSession } from "@/lib/auth";
import { toPaise } from "@/lib/money";
import { escapeRegex, slugify } from "@/lib/utils";
import { sendEmail } from "@/services/email";
import type { ResourceDef, ResourceKey } from "./resources";
import { RESOURCES } from "./resources";

type Doc = Record<string, unknown>;
type Hooks = {
  beforeCreate?: (data: Doc, s: AdminSession) => Promise<Doc> | Doc;
  beforeUpdate?: (data: Doc, existing: Doc, s: AdminSession) => Promise<Doc> | Doc;
  afterUpdate?: (doc: Doc, before: Doc, s: AdminSession) => Promise<void>;
  beforeDelete?: (doc: Doc, s: AdminSession) => Promise<void>;
  afterDelete?: (doc: Doc) => Promise<void>;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyModel = Model<any>;

async function uniqueSlug(model: AnyModel, base: string, excludeId?: unknown) {
  const root = slugify(base) || `item-${Date.now().toString(36)}`;
  let slug = root;
  for (let i = 2; await model.exists({ slug, ...(excludeId ? { _id: { $ne: excludeId } } : {}) }); i++) slug = `${root}-${i}`;
  return slug;
}

const slugHook = (model: AnyModel, from: (d: Doc) => string | undefined): Hooks => ({
  beforeCreate: async (d) => ({ ...d, slug: await uniqueSlug(model, (d.slug as string) || from(d) || "") }),
  beforeUpdate: async (d, ex) => (d.slug !== undefined && d.slug !== ex.slug ? { ...d, slug: await uniqueSlug(model, (d.slug as string) || from(d) || String(ex.slug), ex._id) } : d),
});
const titleEn = (d: Doc) => (d.title as { en?: string })?.en;

export const SERVER_REGISTRY: Record<ResourceKey, { model: AnyModel; populate?: { path: string; select: string }[]; hooks?: Hooks; select?: string }> = {
  projects: {
    model: Project,
    populate: [{ path: "category", select: "name slug" }],
    hooks: {
      ...slugHook(Project, titleEn),
      beforeDelete: async (doc) => {
        if (await Donation.exists({ project: doc._id })) throw new HttpError(409, "This project has donations linked. Unpublish it instead of deleting.");
      },
    },
  },
  categories: {
    model: SevaCategory,
    hooks: {
      ...slugHook(SevaCategory, (d) => (d.name as { en?: string })?.en),
      beforeDelete: async (doc) => {
        if (await Project.exists({ category: doc._id })) throw new HttpError(409, "Projects use this category. Deactivate it instead.");
      },
    },
  },
  donations: {
    model: Donation,
    populate: [{ path: "project", select: "title slug" }],
    hooks: {
      beforeCreate: async (d, s) => {
        const wantsPaid = d.status === "paid";
        return { ...d, donationId: await nextId("DON", { yearly: true }), status: wantsPaid ? "pending" : d.status, consent: true, recordedBy: s.sub, _markPaid: wantsPaid };
      },
      beforeUpdate: async (d, ex) => {
        if (["razorpay", "test"].includes(String(ex.method)) && d.status && d.status !== ex.status)
          throw new HttpError(400, "Online payment status is controlled by the payment gateway and cannot be changed manually.");
        if (ex.status === "paid" && d.status && d.status !== "paid" && d.status !== "refunded")
          throw new HttpError(400, "A paid donation can only be marked as refunded.");
        const wantsPaid = d.status === "paid" && ex.status !== "paid";
        const { status, ...rest } = d;
        return wantsPaid ? { ...rest, _markPaid: true } : { ...rest, ...(status ? { status } : {}) };
      },
    },
  },
  beneficiaries: {
    model: Beneficiary,
    populate: [{ path: "category", select: "name" }],
    hooks: {
      beforeCreate: async (d) => ({ ...d, beneficiaryId: await nextId("BEN") }),
      beforeDelete: async (doc) => {
        if (await AssistanceRecord.exists({ beneficiary: doc._id })) throw new HttpError(409, "Assistance history exists for this beneficiary. Mark as rejected/unverified instead.");
      },
    },
  },
  assistance: {
    model: AssistanceRecord,
    populate: [{ path: "beneficiary", select: "name beneficiaryId" }, { path: "project", select: "title" }, { path: "category", select: "name" }],
    hooks: { beforeCreate: async (d) => ({ ...d, recordId: await nextId("AST", { yearly: true }) }) },
  },
  "help-requests": {
    model: HelpRequest,
    hooks: {
      afterUpdate: async (doc, before) => {
        if (doc.status === "approved" && before.status !== "approved" && !doc.beneficiary) {
          const cat = await SevaCategory.findOne({ slug: doc.category }).select("_id").lean<{ _id: unknown }>();
          const b = await Beneficiary.create({
            beneficiaryId: await nextId("BEN"), name: doc.name, phone: doc.phone, email: doc.email || undefined, city: doc.city,
            category: cat?._id, verificationStatus: "pending", documents: doc.documents, source: "help-request",
            notes: `From help request ${doc.requestId}: ${doc.requiredSupport}`,
          });
          await HelpRequest.updateOne({ _id: doc._id }, { $set: { beneficiary: b._id } });
        }
      },
    },
  },
  volunteers: {
    model: Volunteer,
    populate: [{ path: "assignedEvents", select: "title" }],
    hooks: { beforeCreate: async (d) => ({ ...d, volunteerId: await nextId("VOL") }) },
  },
  applications: {
    model: VolunteerApplication,
    hooks: {
      afterUpdate: async (doc, before, s) => {
        if (before.status === doc.status) return;
        if (doc.status === "approved") {
          const existing = await Volunteer.findOne({ email: doc.email });
          const v = existing ?? (await Volunteer.create({
            volunteerId: await nextId("VOL"), name: doc.name, email: doc.email, phone: doc.phone, city: doc.city,
            skills: doc.skills, interests: doc.interests, availability: doc.availability, isDemo: doc.isDemo,
          }));
          await VolunteerApplication.updateOne({ _id: doc._id }, { $set: { volunteer: v._id, reviewedBy: s.sub } });
        }
        if (doc.status === "approved" || doc.status === "rejected") {
          await sendEmail({
            to: String(doc.email),
            subject: doc.status === "approved" ? "Welcome to Help Care Foundation volunteers" : "Your volunteer application",
            title: doc.status === "approved" ? "Your application is approved" : "Thank you for applying",
            paragraphs: doc.status === "approved"
              ? [`Dear ${doc.name},`, "Thank you for offering your time. Our volunteer coordinator will contact you about upcoming activities."]
              : [`Dear ${doc.name},`, "Thank you for your interest. We are unable to take your application forward at the moment, but we will keep your details for future opportunities."],
          });
        }
      },
    },
  },
  events: {
    model: Event,
    populate: [{ path: "category", select: "name" }],
    hooks: { ...slugHook(Event, titleEn), afterDelete: async (doc) => void (await EventRegistration.deleteMany({ event: doc._id })) },
  },
  registrations: {
    model: EventRegistration,
    populate: [{ path: "event", select: "title slug" }],
    hooks: { afterDelete: async (doc) => void (await Event.updateOne({ _id: doc.event }, { $inc: { registrationCount: -Number(doc.attendees || 1) } })) },
  },
  gallery: {
    model: Gallery,
    populate: [{ path: "category", select: "name" }, { path: "project", select: "title" }, { path: "event", select: "title" }],
    hooks: { beforeCreate: (d) => ({ ...d, type: /\.(mp4|webm|mov)$|\/video\/upload\//i.test(String(d.url)) ? "video" : d.type || "image" }) },
  },
  campaigns: { model: Campaign, populate: [{ path: "project", select: "title" }], hooks: slugHook(Campaign, titleEn) },
  expenses: {
    model: Expense,
    populate: [{ path: "project", select: "title" }],
    hooks: {
      beforeCreate: async (d, s) => ({ ...d, expenseId: await nextId("EXP", { yearly: true }), ...(d.status === "approved" ? { approvedBy: s.sub } : {}) }),
      beforeUpdate: (d, ex, s) => (d.status === "approved" && ex.status !== "approved" ? { ...d, approvedBy: s.sub } : d),
    },
  },
  translations: { model: Translation },
  users: {
    model: User,
    hooks: {
      beforeCreate: async (d) => {
        const { password, ...rest } = d;
        return { ...rest, passwordHash: await hashPassword(String(password)), sessionVersion: 1 };
      },
      beforeUpdate: async (d, ex, s) => {
        if (String(ex._id) === s.sub && (d.active === false || (d.role && d.role !== ex.role)))
          throw new HttpError(400, "You cannot deactivate yourself or change your own role.");
        if (ex.role === "super_admin" && (d.active === false || (d.role && d.role !== "super_admin"))) {
          const others = await User.countDocuments({ role: "super_admin", active: true, _id: { $ne: ex._id } });
          if (others === 0) throw new HttpError(400, "At least one active Super Admin must remain.");
        }
        const revoke = d.active === false || (d.role && d.role !== ex.role);
        return revoke ? { ...d, sessionVersion: Number(ex.sessionVersion || 1) + 1 } : d;
      },
    },
  },
  messages: { model: ContactMessage },
  subscribers: { model: Subscriber },
  audit: { model: AuditLog },
};

/** Convert UI values → storage values (rupees → paise, "" → unset). */
export function toStorage(def: ResourceDef, data: Doc) {
  const out: Doc = {};
  const unset: Record<string, 1> = {};
  for (const [k, v] of Object.entries(data)) {
    const f = def.fields.find((x) => x.name === k);
    if (!f) { out[k] = v; continue; }
    if ((v === "" || v === null || v === undefined) && ["relation", "date", "datetime", "select", "number", "money", "email", "tel", "image", "file"].includes(f.type)) {
      unset[k] = 1;
      continue;
    }
    out[k] = f.type === "money" ? toPaise(Number(v)) : v;
  }
  return { set: out, unset };
}

export function buildListQuery(def: ResourceDef, sp: URLSearchParams) {
  const filter: Record<string, unknown> = {};
  const q = sp.get("q")?.trim();
  if (q) {
    const rx = new RegExp(escapeRegex(q.slice(0, 80)), "i");
    filter.$or = def.searchFields.map((f) => ({ [f]: rx }));
  }
  for (const f of def.filters ?? []) {
    const v = sp.get(f.name);
    if (!v || !f.options.some((o) => o.value === v)) continue;
    filter[f.name] = v === "true" ? true : v === "false" ? { $ne: true } : v;
  }
  // relation filters (e.g. ?event=<id> for registrations, ?project=<id>)
  for (const rel of ["event", "project", "beneficiary", "category"]) {
    const v = sp.get(rel);
    if (v && /^[a-f0-9]{24}$/.test(v)) filter[rel] = v;
  }
  const sortParam = sp.get("sort") || def.defaultSort || "-createdAt";
  const sortField = sortParam.replace(/^-/, "");
  const allowedSort = new Set(["createdAt", "updatedAt", ...def.columns.map((c) => c.name), def.defaultSort?.replace(/^-/, "") ?? ""]);
  const sort: Record<string, 1 | -1> = allowedSort.has(sortField) ? { [sortField]: sortParam.startsWith("-") ? -1 : 1 } : { createdAt: -1 };
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const limit = Math.min(100, Math.max(5, Number(sp.get("limit")) || 20));
  return { filter, sort, page, limit };
}

export { RESOURCES };
