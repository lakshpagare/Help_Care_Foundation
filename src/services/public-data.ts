import "server-only";
import { cache } from "react";
import { isValidObjectId } from "mongoose";
import {
  AssistanceRecord, Donation, Event, Gallery, PageContent, Project, REAL_PAID, SevaCategory, Translation, Volunteer, Campaign,
} from "@/models";
import { safeQuery, serialize } from "@/lib/db";
import { escapeRegex } from "@/lib/utils";
import { SEVA_CONTENT } from "@/config/content";
import { getSettings } from "./settings";

/**
 * Public read layer. Only selects fields safe for the public site, only published / active
 * records, and NEVER touches beneficiaries, help requests or donor personal data.
 */
type L = { en: string; mr: string };
export type PublicCategory = { _id: string; slug: string; name: L; shortDescription: L; description: L; activities: L[]; icon: string; coverImage?: string; donationPurpose: string };
export type PublicProject = {
  _id: string; slug: string; title: L; summary: L; description?: L; category?: { _id: string; name: L; slug: string } | null;
  coverImage?: string; images?: string[]; location?: string; startDate?: string; endDate?: string; status: string;
  fundingGoal: number; amountReceived: number; beneficiaryInfo?: L; beneficiaryCount?: number; isDemo?: boolean; expenses?: number;
};
export type PublicEvent = {
  _id: string; slug: string; title: L; description?: L; category?: { name: L; slug: string } | null; project?: { title: L; slug: string } | null;
  coverImage?: string; images?: string[]; startAt: string; endAt?: string; location?: string; registrationOpen: boolean;
  capacity: number; registrationCount: number; status: string; isDemo?: boolean;
};
export type PublicMedia = { _id: string; title: L; type: "image" | "video"; url: string; thumbnailUrl?: string; width?: number; height?: number; isDemo?: boolean; category?: { name: L; slug: string } | null };

const FALLBACK_CATEGORIES: PublicCategory[] = SEVA_CONTENT.map((c) => ({ ...c, _id: c.slug }));

const PROJECT_FIELDS = "slug title summary category coverImage location startDate endDate status fundingGoal amountReceived beneficiaryCount isDemo";

export const getCategories = cache(async () =>
  safeQuery(async () => {
    const rows = await SevaCategory.find({ active: true }).sort({ order: 1 }).lean();
    return rows.length ? (serialize(rows) as unknown as PublicCategory[]) : FALLBACK_CATEGORIES;
  }, FALLBACK_CATEGORIES),
);

export const getCategory = cache(async (slug: string) => {
  const all = await getCategories();
  return all.find((c) => c.slug === slug) ?? null;
});

export async function getProjects(opts: { q?: string; category?: string; status?: string; page?: number; limit?: number; featured?: boolean } = {}) {
  const limit = Math.min(24, opts.limit ?? 9);
  const page = Math.max(1, opts.page ?? 1);
  return safeQuery(async () => {
    const filter: Record<string, unknown> = { published: true };
    if (opts.status && ["upcoming", "ongoing", "completed", "paused"].includes(opts.status)) filter.status = opts.status;
    if (opts.featured) filter.featured = true;
    if (opts.category) {
      const cat = await SevaCategory.findOne({ slug: opts.category }).select("_id").lean();
      filter.category = cat?._id ?? null;
    }
    if (opts.q) {
      const rx = new RegExp(escapeRegex(opts.q.slice(0, 60)), "i");
      filter.$or = [{ "title.en": rx }, { "title.mr": rx }, { "summary.en": rx }, { location: rx }];
    }
    const [items, total] = await Promise.all([
      Project.find(filter).select(PROJECT_FIELDS).populate("category", "name slug").sort({ featured: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Project.countDocuments(filter),
    ]);
    return { items: serialize(items) as unknown as PublicProject[], total, page, pages: Math.max(1, Math.ceil(total / limit)) };
  }, { items: [] as PublicProject[], total: 0, page: 1, pages: 1 });
}

export const getPublicProject = cache(async (idOrSlug: string) =>
  safeQuery(async () => {
    const where = isValidObjectId(idOrSlug) ? { _id: idOrSlug, published: true } : { slug: idOrSlug, published: true };
    const p = await Project.findOne(where).select(PROJECT_FIELDS + " description images beneficiaryInfo").populate("category", "name slug").lean();
    if (!p) return null;
    const { Expense } = await import("@/models");
    const exp = await Expense.aggregate([{ $match: { project: p._id, status: "approved" } }, { $group: { _id: null, total: { $sum: "$amount" } } }]);
    return { ...(serialize(p) as unknown as PublicProject), expenses: exp[0]?.total ?? 0 };
  }, null),
);

export async function getEvents(opts: { when?: "upcoming" | "past"; category?: string; page?: number; limit?: number; project?: string } = {}) {
  const limit = Math.min(24, opts.limit ?? 9);
  const page = Math.max(1, opts.page ?? 1);
  return safeQuery(async () => {
    const now = new Date();
    const filter: Record<string, unknown> = { published: true };
    if (opts.when === "upcoming") Object.assign(filter, { startAt: { $gte: now }, status: { $ne: "cancelled" } });
    if (opts.when === "past") filter.startAt = { $lt: now };
    if (opts.project && isValidObjectId(opts.project)) filter.project = opts.project;
    if (opts.category) {
      const cat = await SevaCategory.findOne({ slug: opts.category }).select("_id").lean();
      filter.category = cat?._id ?? null;
    }
    const [items, total] = await Promise.all([
      Event.find(filter).populate("category", "name slug").sort({ startAt: opts.when === "past" ? -1 : 1 }).skip((page - 1) * limit).limit(limit).lean(),
      Event.countDocuments(filter),
    ]);
    return { items: serialize(items) as unknown as PublicEvent[], total, page, pages: Math.max(1, Math.ceil(total / limit)) };
  }, { items: [] as PublicEvent[], total: 0, page: 1, pages: 1 });
}

export const getPublicEvent = cache(async (idOrSlug: string) =>
  safeQuery(async () => {
    const where = isValidObjectId(idOrSlug) ? { _id: idOrSlug, published: true } : { slug: idOrSlug, published: true };
    const e = await Event.findOne(where).populate("category", "name slug").populate("project", "title slug").lean();
    return e ? (serialize(e) as unknown as PublicEvent) : null;
  }, null),
);

export async function getGallery(opts: { category?: string; project?: string; event?: string; type?: string; page?: number; limit?: number; featured?: boolean } = {}) {
  const limit = Math.min(48, opts.limit ?? 24);
  const page = Math.max(1, opts.page ?? 1);
  return safeQuery(async () => {
    const filter: Record<string, unknown> = { published: true };
    if (opts.type === "image" || opts.type === "video") filter.type = opts.type;
    if (opts.featured) filter.featured = true;
    if (opts.project && isValidObjectId(opts.project)) filter.project = opts.project;
    if (opts.event && isValidObjectId(opts.event)) filter.event = opts.event;
    if (opts.category) {
      const cat = await SevaCategory.findOne({ slug: opts.category }).select("_id").lean();
      filter.category = cat?._id ?? null;
    }
    const [items, total] = await Promise.all([
      Gallery.find(filter).populate("category", "name slug").sort({ featured: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Gallery.countDocuments(filter),
    ]);
    return { items: serialize(items) as unknown as PublicMedia[], total, page, pages: Math.max(1, Math.ceil(total / limit)) };
  }, { items: [] as PublicMedia[], total: 0, page: 1, pages: 1 });
}

export type ImpactData = {
  computed: { key: string; value: number }[];
  metrics: { key: string; label: L; value: number; year?: number; verified: boolean; isDemo: boolean }[];
  yearly: { year: number; donations: number; assistance: number; projectsCompleted: number }[];
  hasRealData: boolean;
  annualReports: { year: number; title: L; url: string }[];
};

/** Impact numbers: computed from verified records + admin-entered verified metrics. Demo data excluded. */
export const getImpact = cache(async (): Promise<ImpactData> => {
  const settings = await getSettings();
  const base: ImpactData = { computed: [], metrics: settings.impactMetrics, yearly: [], hasRealData: false, annualReports: settings.annualReports };
  return safeQuery(async () => {
    const real = { isDemo: { $ne: true } };
    const [projectsCompleted, activeProjects, assistanceDone, volunteers, donationAgg, yearlyDon, yearlyAst, yearlyProj] = await Promise.all([
      Project.countDocuments({ ...real, status: "completed", published: true }),
      Project.countDocuments({ ...real, status: "ongoing", published: true }),
      AssistanceRecord.countDocuments({ ...real, status: "completed" }),
      Volunteer.countDocuments({ ...real, status: "active" }),
      Donation.aggregate([{ $match: REAL_PAID }, { $group: { _id: null, n: { $sum: 1 } } }]),
      Donation.aggregate([{ $match: REAL_PAID }, { $group: { _id: { $year: "$paidAt" }, total: { $sum: "$amount" } } }]),
      AssistanceRecord.aggregate([{ $match: { ...real, status: "completed" } }, { $group: { _id: { $year: "$date" }, n: { $sum: 1 } } }]),
      Project.aggregate([{ $match: { ...real, status: "completed" } }, { $group: { _id: { $year: { $ifNull: ["$endDate", "$updatedAt"] } }, n: { $sum: 1 } } }]),
    ]);
    const years = new Set<number>([...yearlyDon, ...yearlyAst, ...yearlyProj].map((r) => r._id).filter(Boolean));
    const yearly = [...years].sort().map((y) => ({
      year: y,
      donations: yearlyDon.find((r) => r._id === y)?.total ?? 0,
      assistance: yearlyAst.find((r) => r._id === y)?.n ?? 0,
      projectsCompleted: yearlyProj.find((r) => r._id === y)?.n ?? 0,
    }));
    const computed = [
      { key: "projects-completed", value: projectsCompleted },
      { key: "projects-active", value: activeProjects },
      { key: "assistance-completed", value: assistanceDone },
      { key: "volunteers", value: volunteers },
      { key: "donors", value: donationAgg[0]?.n ?? 0 },
    ];
    return { ...base, computed, yearly, hasRealData: computed.some((c) => c.value > 0) || settings.impactMetrics.some((m) => m.verified && !m.isDemo) };
  }, base);
});

export const getPageContent = cache(async (key: string) =>
  safeQuery(async () => {
    const p = await PageContent.findOne({ key }).lean();
    return p ? (serialize(p) as { sections: Record<string, Record<string, unknown>>; seo?: { title?: L; description?: L; ogImage?: string } }) : null;
  }, null),
);

export const getTranslationOverrides = cache(async () =>
  safeQuery(async () => {
    const rows = await Translation.find({}).select("key en mr").lean<{ key: string; en: string; mr: string }[]>();
    return rows;
  }, [] as { key: string; en: string; mr: string }[]),
);

export const getActiveAnnouncementCampaign = cache(async () =>
  safeQuery(async () => {
    const c = await Campaign.findOne({ active: true, showAnnouncement: true }).sort({ updatedAt: -1 }).select("title slug donationPurpose isDemo").lean();
    return c ? (serialize(c) as { title: L; slug: string; donationPurpose: string; isDemo?: boolean }) : null;
  }, null),
);
