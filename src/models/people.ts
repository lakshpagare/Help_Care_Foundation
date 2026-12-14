import { Schema } from "mongoose";
import { model, baseOpts } from "./_shared";
import { ASSISTANCE_STATUSES } from "../config/site";

/* ─────────── Beneficiary (PRIVATE — admin only) ─────────── */
const BeneficiarySchema = new Schema(
  {
    beneficiaryId: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    category: { type: Schema.Types.ObjectId, ref: "SevaCategory", index: true },
    phone: { type: String, trim: true },
    email: { type: String, lowercase: true, trim: true },
    address: String,
    city: { type: String, trim: true, index: true },
    householdSize: { type: Number, min: 1 },
    verificationStatus: { type: String, enum: ["unverified", "pending", "verified", "rejected"], default: "pending", index: true },
    documents: [String],
    notes: String,
    source: { type: String, enum: ["admin", "help-request"], default: "admin" },
    isDemo: { type: Boolean, default: false, index: true },
  },
  baseOpts,
);
BeneficiarySchema.index({ name: "text", beneficiaryId: "text", city: "text" });
export const Beneficiary = model("Beneficiary", BeneficiarySchema);

/* ─────────── AssistanceRecord ─────────── */
const AssistanceRecordSchema = new Schema(
  {
    recordId: { type: String, required: true, unique: true },
    beneficiary: { type: Schema.Types.ObjectId, ref: "Beneficiary", index: true },
    project: { type: Schema.Types.ObjectId, ref: "Project", index: true },
    category: { type: Schema.Types.ObjectId, ref: "SevaCategory", index: true },
    assistanceType: { type: String, required: true, trim: true },
    description: String,
    amount: { type: Number, default: 0, min: 0 }, // paise
    quantity: { type: Number, default: 0, min: 0 }, // e.g. food kits
    date: { type: Date, default: Date.now, index: true },
    method: { type: String, enum: ["cash", "bank-transfer", "in-kind", "service", "upi", "cheque", "other"], default: "in-kind" },
    status: { type: String, enum: ASSISTANCE_STATUSES, default: "pending", index: true },
    supportingRecords: [String],
    isDemo: { type: Boolean, default: false, index: true },
  },
  baseOpts,
);
export const AssistanceRecord = model("AssistanceRecord", AssistanceRecordSchema);

/* ─────────── Help requests from the public /request-help form (PRIVATE) ─────────── */
const HelpRequestSchema = new Schema(
  {
    requestId: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, lowercase: true, trim: true },
    category: { type: String, required: true },
    description: { type: String, required: true, maxlength: 3000 },
    city: { type: String, required: true },
    requiredSupport: { type: String, required: true },
    documents: [String],
    consent: { type: Boolean, required: true },
    status: { type: String, enum: ["new", "under-review", "approved", "rejected", "closed"], default: "new", index: true },
    reviewNotes: String,
    beneficiary: { type: Schema.Types.ObjectId, ref: "Beneficiary" },
  },
  baseOpts,
);
export const HelpRequest = model("HelpRequest", HelpRequestSchema);

/* ─────────── VolunteerApplication ─────────── */
const VolunteerApplicationSchema = new Schema(
  {
    applicationId: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    phone: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    ageGroup: { type: String, enum: ["18-25", "26-40", "41-60", "60+", ""], default: "" },
    skills: [String],
    interests: [String],
    availability: { type: String, required: true },
    message: String,
    consent: { type: Boolean, required: true },
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending", index: true },
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
    volunteer: { type: Schema.Types.ObjectId, ref: "Volunteer" },
    isDemo: { type: Boolean, default: false },
  },
  baseOpts,
);
export const VolunteerApplication = model("VolunteerApplication", VolunteerApplicationSchema);

/* ─────────── Volunteer ─────────── */
const VolunteerSchema = new Schema(
  {
    volunteerId: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true, unique: true },
    phone: { type: String, trim: true },
    city: { type: String, trim: true, index: true },
    skills: [String],
    interests: [String],
    availability: String,
    status: { type: String, enum: ["active", "inactive"], default: "active", index: true },
    assignedEvents: [{ type: Schema.Types.ObjectId, ref: "Event" }],
    participation: [{ event: { type: Schema.Types.ObjectId, ref: "Event" }, hours: Number, date: Date, note: String }],
    isDemo: { type: Boolean, default: false, index: true },
  },
  baseOpts,
);
VolunteerSchema.index({ name: "text", email: "text", city: "text" });
export const Volunteer = model("Volunteer", VolunteerSchema);

/* ─────────── ContactMessage ─────────── */
const ContactMessageSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: String,
    subject: { type: String, required: true },
    message: { type: String, required: true, maxlength: 3000 },
    status: { type: String, enum: ["new", "read", "replied", "archived"], default: "new", index: true },
  },
  baseOpts,
);
export const ContactMessage = model("ContactMessage", ContactMessageSchema);

/* ─────────── Newsletter subscribers ─────────── */
const SubscriberSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    locale: { type: String, default: "en" },
    active: { type: Boolean, default: true },
  },
  baseOpts,
);
export const Subscriber = model("Subscriber", SubscriberSchema);
