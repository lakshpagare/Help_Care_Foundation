import { Schema } from "mongoose";
import { model, baseOpts, LText } from "./_shared";

/* ─────────── Notification (admin bell) ─────────── */
const NotificationSchema = new Schema(
  {
    type: { type: String, enum: ["donation", "volunteer", "help-request", "contact", "event", "system"], required: true },
    title: { type: String, required: true },
    message: String,
    link: String,
    module: { type: String, index: true }, // permission module that may see it
    readBy: [{ type: Schema.Types.ObjectId, ref: "User" }],
  },
  baseOpts,
);
NotificationSchema.index({ createdAt: -1 });
export const Notification = model("Notification", NotificationSchema);

/* ─────────── AuditLog ─────────── */
const AuditLogSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", index: true },
    userEmail: String,
    action: { type: String, required: true }, // create / update / delete / login / export ...
    module: { type: String, required: true, index: true },
    targetId: String,
    summary: String,
    ip: String,
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false },
);
AuditLogSchema.index({ createdAt: -1 });
export const AuditLog = model("AuditLog", AuditLogSchema);

/* ─────────── OrganizationSettings (singleton key="main") ─────────── */
const OrganizationSettingsSchema = new Schema(
  {
    key: { type: String, default: "main", unique: true },
    name: LText,
    tagline: LText,
    announcement: { enabled: { type: Boolean, default: false }, text: LText, link: String },
    contact: {
      phone: String,
      whatsapp: String,
      email: String,
      address: LText,
      mapEmbedUrl: String, // must be a https://www.google.com/maps/embed?... URL
      officeHours: LText,
    },
    social: { facebook: String, instagram: String, youtube: String, x: String, linkedin: String },
    legal: {
      registrationNumber: String,
      panNumber: String,
      has80G: { type: Boolean, default: false },
      reg80GNumber: String,
      reg80GValidity: String,
      has12A: { type: Boolean, default: false },
    },
    bank: { accountName: String, accountNumber: String, ifsc: String, bankName: String, branch: String, upiId: String },
    donations: { monthlyEnabled: { type: Boolean, default: false }, minAmountRupees: { type: Number, default: 100 } },
    /** Admin-entered impact metrics. Only `verified: true && !isDemo` are shown as achievements. */
    impactMetrics: [
      {
        key: String, // people-helped / students / medical-camps / seniors / food-kits / animal-welfare / projects
        label: LText,
        value: Number,
        year: Number,
        verified: { type: Boolean, default: false },
        isDemo: { type: Boolean, default: false },
      },
    ],
    annualReports: [{ year: Number, title: LText, url: String }],
    footer: { about: LText, copyright: LText },
    seo: { title: LText, description: LText, ogImage: String },
  },
  baseOpts,
);
export const OrganizationSettings = model("OrganizationSettings", OrganizationSettingsSchema);
