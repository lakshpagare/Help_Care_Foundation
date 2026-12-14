import { Schema } from "mongoose";
import { model, baseOpts, LText } from "./_shared";
import { PROJECT_STATUSES } from "../config/site";

/* ─────────── SevaCategory ─────────── */
const SevaCategorySchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: LText,
    shortDescription: LText,
    description: LText,
    activities: [LText],
    icon: { type: String, default: "HeartHandshake" },
    coverImage: String,
    donationPurpose: { type: String, default: "general" },
    order: { type: Number, default: 0, index: true },
    active: { type: Boolean, default: true, index: true },
    isDemo: { type: Boolean, default: false },
  },
  baseOpts,
);
export const SevaCategory = model("SevaCategory", SevaCategorySchema);

/* ─────────── Project ─────────── */
const ProjectSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    title: LText,
    summary: LText,
    description: LText,
    category: { type: Schema.Types.ObjectId, ref: "SevaCategory", index: true },
    coverImage: String,
    images: [String],
    location: String,
    startDate: Date,
    endDate: Date,
    status: { type: String, enum: PROJECT_STATUSES, default: "upcoming", index: true },
    fundingGoal: { type: Number, default: 0, min: 0 }, // paise
    amountReceived: { type: Number, default: 0, min: 0 }, // paise (verified donations + manual)
    beneficiaryInfo: LText, // public, aggregated — never personal details
    beneficiaryCount: { type: Number, default: 0, min: 0 },
    featured: { type: Boolean, default: false, index: true },
    published: { type: Boolean, default: true, index: true },
    isDemo: { type: Boolean, default: false, index: true },
  },
  baseOpts,
);
ProjectSchema.index({ "title.en": "text", "title.mr": "text", "summary.en": "text", location: "text" });
ProjectSchema.index({ published: 1, status: 1, createdAt: -1 });
export const Project = model("Project", ProjectSchema);

/* ─────────── Event ─────────── */
const EventSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    title: LText,
    description: LText,
    category: { type: Schema.Types.ObjectId, ref: "SevaCategory", index: true },
    project: { type: Schema.Types.ObjectId, ref: "Project", index: true },
    coverImage: String,
    images: [String],
    startAt: { type: Date, required: true, index: true },
    endAt: Date,
    location: String,
    registrationOpen: { type: Boolean, default: true },
    capacity: { type: Number, default: 0, min: 0 }, // 0 = unlimited
    registrationCount: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ["scheduled", "cancelled", "completed"], default: "scheduled", index: true },
    published: { type: Boolean, default: true, index: true },
    isDemo: { type: Boolean, default: false },
  },
  baseOpts,
);
EventSchema.index({ "title.en": "text", "title.mr": "text", location: "text" });
export const Event = model("Event", EventSchema);

/* ─────────── EventRegistration ─────────── */
const EventRegistrationSchema = new Schema(
  {
    event: { type: Schema.Types.ObjectId, ref: "Event", required: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    attendees: { type: Number, default: 1, min: 1, max: 20 },
    message: String,
    status: { type: String, enum: ["registered", "attended", "cancelled"], default: "registered" },
  },
  baseOpts,
);
EventRegistrationSchema.index({ event: 1, email: 1 }, { unique: true });
export const EventRegistration = model("EventRegistration", EventRegistrationSchema);

/* ─────────── Gallery ─────────── */
const GallerySchema = new Schema(
  {
    title: LText,
    type: { type: String, enum: ["image", "video"], default: "image", index: true },
    url: { type: String, required: true },
    thumbnailUrl: String,
    width: Number,
    height: Number,
    category: { type: Schema.Types.ObjectId, ref: "SevaCategory", index: true },
    project: { type: Schema.Types.ObjectId, ref: "Project", index: true },
    event: { type: Schema.Types.ObjectId, ref: "Event", index: true },
    featured: { type: Boolean, default: false, index: true },
    published: { type: Boolean, default: true },
    isDemo: { type: Boolean, default: false },
  },
  baseOpts,
);
export const Gallery = model("Gallery", GallerySchema);

/* ─────────── Campaign ─────────── */
const CampaignSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true },
    title: LText,
    description: LText,
    project: { type: Schema.Types.ObjectId, ref: "Project" },
    donationPurpose: { type: String, default: "general" },
    goal: { type: Number, default: 0, min: 0 }, // paise
    raised: { type: Number, default: 0, min: 0 }, // paise
    startDate: Date,
    endDate: Date,
    active: { type: Boolean, default: true, index: true },
    showAnnouncement: { type: Boolean, default: false },
    isDemo: { type: Boolean, default: false },
  },
  baseOpts,
);
export const Campaign = model("Campaign", CampaignSchema);

/* ─────────── PageContent (CMS) ─────────── */
const PageContentSchema = new Schema(
  {
    key: { type: String, required: true, unique: true }, // e.g. "home", "about"
    sections: { type: Schema.Types.Mixed, default: {} }, // { hero: { title: {en,mr}, ... } }
    seo: { title: LText, description: LText, ogImage: String },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  baseOpts,
);
export const PageContent = model("PageContent", PageContentSchema);

/* ─────────── Translation (UI string overrides) ─────────── */
const TranslationSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, trim: true }, // dotted path e.g. "nav.about"
    en: { type: String, default: "" },
    mr: { type: String, default: "" },
    reviewed: { type: Boolean, default: false },
    note: String,
  },
  baseOpts,
);
export const Translation = model("Translation", TranslationSchema);
