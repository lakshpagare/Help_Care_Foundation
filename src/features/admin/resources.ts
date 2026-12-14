/**
 * Admin resource registry — a single declarative description of each manageable collection.
 * Used by: the generic admin UI (tables, forms, filters), the generic API (validation,
 * search, filters, permissions) and CSV export. Client-safe: no server imports.
 */
import type { Module } from "@/lib/permissions";
import { PROJECT_STATUSES, ASSISTANCE_STATUSES, DONATION_PURPOSES } from "@/config/site";
import { ROLES, ROLE_LABELS } from "@/lib/permissions";

export type FieldType =
  | "text" | "email" | "tel" | "textarea" | "richtext" | "number" | "money" | "date" | "datetime"
  | "select" | "tags" | "checkbox" | "image" | "images" | "file" | "files" | "relation" | "relations"
  | "ltext" | "ltextarea" | "lrichtext" | "password";

export type Option = { value: string; label: string };

export type Field = {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: readonly Option[];
  relation?: ResourceKey;
  help?: string;
  min?: number;
  max?: number;
  /** only on create form */
  createOnly?: boolean;
  /** never editable through the UI after create */
  readOnly?: boolean;
  /** hidden from forms (set by server) */
  hidden?: boolean;
  default?: unknown;
  full?: boolean; // span full width in the form grid
  folder?: string; // upload folder
  privateUpload?: boolean;
};

export type Column = {
  name: string;
  label: string;
  format?: "money" | "date" | "datetime" | "badge" | "bool" | "ltext" | "relation" | "image" | "tags" | "role";
};

export type QuickAction = { label: string; patch: Record<string, unknown>; when?: Record<string, unknown>; tone?: "green" | "red" | "gold" };

export type ResourceDef = {
  key: ResourceKey;
  label: string;
  singular: string;
  module: Module;
  fields: Field[];
  columns: Column[];
  filters?: { name: string; label: string; options: readonly Option[] }[];
  searchFields: string[];
  defaultSort?: string;
  canCreate?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  quickActions?: QuickAction[];
  labelField: string;
  exportable?: boolean;
  publicLink?: (row: Record<string, unknown>) => string | null;
};

const opts = (vals: readonly string[], labels?: Record<string, string>): Option[] =>
  vals.map((v) => ({ value: v, label: labels?.[v] ?? v.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) }));

const YESNO = opts(["true", "false"], { true: "Yes", false: "No" });

export const RESOURCE_KEYS = [
  "projects", "categories", "donations", "beneficiaries", "assistance", "help-requests", "volunteers",
  "applications", "events", "registrations", "gallery", "campaigns", "expenses", "translations",
  "users", "messages", "subscribers", "audit",
] as const;
export type ResourceKey = (typeof RESOURCE_KEYS)[number];

export const RESOURCES: Record<ResourceKey, ResourceDef> = {
  projects: {
    key: "projects", label: "Projects", singular: "Project", module: "projects", labelField: "title.en",
    searchFields: ["title.en", "title.mr", "location", "slug"],
    fields: [
      { name: "title", label: "Title", type: "ltext", required: true, full: true },
      { name: "slug", label: "URL slug", type: "text", help: "Leave blank to generate from English title" },
      { name: "category", label: "Seva category", type: "relation", relation: "categories", required: true },
      { name: "summary", label: "Short summary", type: "ltextarea", full: true },
      { name: "description", label: "Full description", type: "lrichtext", full: true },
      { name: "coverImage", label: "Cover image", type: "image", folder: "projects" },
      { name: "images", label: "Image gallery", type: "images", folder: "projects", full: true },
      { name: "location", label: "Location", type: "text" },
      { name: "status", label: "Status", type: "select", options: opts(PROJECT_STATUSES), required: true, default: "upcoming" },
      { name: "startDate", label: "Start date", type: "date" },
      { name: "endDate", label: "End date", type: "date" },
      { name: "fundingGoal", label: "Funding goal (₹)", type: "money", min: 0 },
      { name: "amountReceived", label: "Amount received (₹)", type: "money", min: 0, help: "Verified online donations are added automatically" },
      { name: "beneficiaryCount", label: "Beneficiaries (count)", type: "number", min: 0 },
      { name: "beneficiaryInfo", label: "Beneficiary summary (public, no personal data)", type: "ltextarea", full: true },
      { name: "featured", label: "Featured on homepage", type: "checkbox" },
      { name: "published", label: "Published", type: "checkbox", default: true },
      { name: "isDemo", label: "DEMO record", type: "checkbox" },
    ],
    columns: [
      { name: "coverImage", label: "", format: "image" },
      { name: "title", label: "Title", format: "ltext" },
      { name: "category", label: "Category", format: "relation" },
      { name: "status", label: "Status", format: "badge" },
      { name: "fundingGoal", label: "Goal", format: "money" },
      { name: "amountReceived", label: "Received", format: "money" },
      { name: "published", label: "Live", format: "bool" },
    ],
    filters: [
      { name: "status", label: "Status", options: opts(PROJECT_STATUSES) },
      { name: "featured", label: "Featured", options: YESNO },
      { name: "isDemo", label: "Demo", options: YESNO },
    ],
    exportable: true,
    publicLink: (r) => `/en/projects/${r.slug}`,
  },

  categories: {
    key: "categories", label: "Seva Categories", singular: "Category", module: "categories", labelField: "name.en",
    searchFields: ["name.en", "name.mr", "slug"], defaultSort: "order",
    fields: [
      { name: "name", label: "Name", type: "ltext", required: true, full: true },
      { name: "slug", label: "URL slug", type: "text", help: "e.g. education → /seva/education" },
      { name: "icon", label: "Icon", type: "select", options: opts(["GraduationCap", "HeartHandshake", "Stethoscope", "Soup", "PawPrint", "Home", "Sprout", "HandHeart", "Users", "Leaf"]) },
      { name: "donationPurpose", label: "Linked donation purpose", type: "select", options: opts(DONATION_PURPOSES) },
      { name: "shortDescription", label: "Card description", type: "ltextarea", full: true },
      { name: "description", label: "Page introduction", type: "lrichtext", full: true },
      { name: "coverImage", label: "Hero image", type: "image", folder: "categories" },
      { name: "order", label: "Display order", type: "number", min: 0 },
      { name: "active", label: "Active", type: "checkbox", default: true },
    ],
    columns: [
      { name: "order", label: "#" },
      { name: "coverImage", label: "", format: "image" },
      { name: "name", label: "Name", format: "ltext" },
      { name: "slug", label: "Slug" },
      { name: "active", label: "Active", format: "bool" },
    ],
    quickActions: [
      { label: "Deactivate", patch: { active: false }, when: { active: true }, tone: "red" },
      { label: "Activate", patch: { active: true }, when: { active: false }, tone: "green" },
    ],
    canDelete: true,
    publicLink: (r) => `/en/seva/${r.slug}`,
  },

  donations: {
    key: "donations", label: "Donations", singular: "Offline Donation", module: "donations", labelField: "donationId",
    searchFields: ["donationId", "donorName", "email", "razorpayPaymentId", "transactionRef", "receiptNumber"],
    fields: [
      { name: "donorName", label: "Donor name", type: "text", required: true, createOnly: true },
      { name: "email", label: "Email", type: "email", required: true, createOnly: true },
      { name: "phone", label: "Phone", type: "tel", createOnly: true },
      { name: "pan", label: "PAN (only if 80G applies)", type: "text", createOnly: true },
      { name: "amount", label: "Amount (₹)", type: "money", required: true, min: 1, createOnly: true },
      { name: "purpose", label: "Purpose", type: "select", options: opts(DONATION_PURPOSES), required: true, default: "general", createOnly: true },
      { name: "project", label: "Project", type: "relation", relation: "projects", createOnly: true },
      { name: "method", label: "Method", type: "select", options: opts(["cash", "cheque", "bank-transfer", "upi-offline"]), required: true, createOnly: true },
      { name: "transactionRef", label: "UTR / Cheque / Ref no.", type: "text" },
      { name: "status", label: "Status", type: "select", options: opts(["pending", "paid", "failed", "refunded"]), required: true, default: "paid" },
      { name: "anonymous", label: "Anonymous", type: "checkbox" },
      { name: "notes", label: "Internal notes", type: "textarea", full: true },
    ],
    columns: [
      { name: "donationId", label: "Donation ID" },
      { name: "donorName", label: "Donor" },
      { name: "amount", label: "Amount", format: "money" },
      { name: "purpose", label: "Purpose", format: "badge" },
      { name: "method", label: "Method", format: "badge" },
      { name: "status", label: "Status", format: "badge" },
      { name: "createdAt", label: "Date", format: "datetime" },
    ],
    filters: [
      { name: "status", label: "Status", options: opts(["created", "pending", "paid", "failed", "refunded"]) },
      { name: "purpose", label: "Purpose", options: opts(DONATION_PURPOSES) },
      { name: "method", label: "Method", options: opts(["razorpay", "bank-transfer", "cash", "cheque", "upi-offline", "test"]) },
      { name: "isDemo", label: "Demo", options: YESNO },
      { name: "isTest", label: "Test mode", options: YESNO },
    ],
    canDelete: false,
    quickActions: [{ label: "Mark received", patch: { status: "paid" }, when: { status: "pending" }, tone: "green" }],
    exportable: true,
  },

  beneficiaries: {
    key: "beneficiaries", label: "Beneficiaries", singular: "Beneficiary", module: "beneficiaries", labelField: "name",
    searchFields: ["name", "beneficiaryId", "city", "phone"],
    fields: [
      { name: "name", label: "Full name", type: "text", required: true },
      { name: "category", label: "Assistance category", type: "relation", relation: "categories" },
      { name: "phone", label: "Phone", type: "tel" },
      { name: "email", label: "Email", type: "email" },
      { name: "city", label: "City / Village", type: "text" },
      { name: "householdSize", label: "Household size", type: "number", min: 1 },
      { name: "address", label: "Address", type: "textarea", full: true },
      { name: "verificationStatus", label: "Verification", type: "select", options: opts(["unverified", "pending", "verified", "rejected"]), default: "pending" },
      { name: "documents", label: "Documents (only where necessary)", type: "files", folder: "beneficiaries", privateUpload: true, full: true },
      { name: "notes", label: "Private notes", type: "textarea", full: true },
      { name: "isDemo", label: "DEMO record", type: "checkbox" },
    ],
    columns: [
      { name: "beneficiaryId", label: "ID" },
      { name: "name", label: "Name" },
      { name: "category", label: "Category", format: "relation" },
      { name: "city", label: "City" },
      { name: "verificationStatus", label: "Verification", format: "badge" },
      { name: "createdAt", label: "Added", format: "date" },
    ],
    filters: [{ name: "verificationStatus", label: "Verification", options: opts(["unverified", "pending", "verified", "rejected"]) }],
    quickActions: [{ label: "Verify", patch: { verificationStatus: "verified" }, when: { verificationStatus: "pending" }, tone: "green" }],
    exportable: true,
  },

  assistance: {
    key: "assistance", label: "Assistance Records", singular: "Assistance Record", module: "assistance", labelField: "recordId",
    searchFields: ["recordId", "assistanceType", "description"],
    fields: [
      { name: "beneficiary", label: "Beneficiary", type: "relation", relation: "beneficiaries" },
      { name: "project", label: "Project", type: "relation", relation: "projects" },
      { name: "category", label: "Category", type: "relation", relation: "categories" },
      { name: "assistanceType", label: "Assistance type", type: "text", required: true, help: "e.g. School fees, Food kit, Medicines" },
      { name: "amount", label: "Amount (₹)", type: "money", min: 0 },
      { name: "quantity", label: "Quantity (kits / items)", type: "number", min: 0 },
      { name: "date", label: "Date", type: "date", required: true },
      { name: "method", label: "Payment / distribution method", type: "select", options: opts(["cash", "bank-transfer", "in-kind", "service", "upi", "cheque", "other"]) },
      { name: "status", label: "Status", type: "select", options: opts(ASSISTANCE_STATUSES), default: "pending" },
      { name: "description", label: "Description", type: "textarea", full: true },
      { name: "supportingRecords", label: "Supporting records", type: "files", folder: "assistance", privateUpload: true, full: true },
      { name: "isDemo", label: "DEMO record", type: "checkbox" },
    ],
    columns: [
      { name: "recordId", label: "Record" },
      { name: "beneficiary", label: "Beneficiary", format: "relation" },
      { name: "assistanceType", label: "Type" },
      { name: "amount", label: "Amount", format: "money" },
      { name: "date", label: "Date", format: "date" },
      { name: "status", label: "Status", format: "badge" },
    ],
    filters: [{ name: "status", label: "Status", options: opts(ASSISTANCE_STATUSES) }],
    quickActions: [
      { label: "Approve", patch: { status: "approved" }, when: { status: "pending" }, tone: "green" },
      { label: "Reject", patch: { status: "rejected" }, when: { status: "pending" }, tone: "red" },
      { label: "Complete", patch: { status: "completed" }, when: { status: "in-progress" }, tone: "green" },
    ],
    exportable: true,
  },

  "help-requests": {
    key: "help-requests", label: "Help Requests", singular: "Help Request", module: "beneficiaries", labelField: "requestId",
    searchFields: ["requestId", "name", "city", "phone"],
    canCreate: false,
    fields: [
      { name: "name", label: "Applicant", type: "text", readOnly: true },
      { name: "phone", label: "Phone", type: "tel", readOnly: true },
      { name: "email", label: "Email", type: "email", readOnly: true },
      { name: "category", label: "Category", type: "text", readOnly: true },
      { name: "city", label: "City", type: "text", readOnly: true },
      { name: "requiredSupport", label: "Required support", type: "text", readOnly: true, full: true },
      { name: "description", label: "Description", type: "textarea", readOnly: true, full: true },
      { name: "documents", label: "Documents", type: "files", readOnly: true, full: true },
      { name: "status", label: "Review status", type: "select", options: opts(["new", "under-review", "approved", "rejected", "closed"]) },
      { name: "reviewNotes", label: "Private review notes", type: "textarea", full: true },
    ],
    columns: [
      { name: "requestId", label: "Request" },
      { name: "name", label: "Applicant" },
      { name: "category", label: "Category", format: "badge" },
      { name: "city", label: "City" },
      { name: "status", label: "Status", format: "badge" },
      { name: "createdAt", label: "Received", format: "date" },
    ],
    filters: [{ name: "status", label: "Status", options: opts(["new", "under-review", "approved", "rejected", "closed"]) }],
    quickActions: [
      { label: "Start review", patch: { status: "under-review" }, when: { status: "new" }, tone: "gold" },
      { label: "Approve → Beneficiary", patch: { status: "approved" }, when: { status: "under-review" }, tone: "green" },
      { label: "Reject", patch: { status: "rejected" }, when: { status: "under-review" }, tone: "red" },
    ],
    exportable: true,
  },

  volunteers: {
    key: "volunteers", label: "Volunteers", singular: "Volunteer", module: "volunteers", labelField: "name",
    searchFields: ["name", "email", "city", "volunteerId"],
    fields: [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "email", label: "Email", type: "email", required: true },
      { name: "phone", label: "Phone", type: "tel" },
      { name: "city", label: "City", type: "text" },
      { name: "skills", label: "Skills", type: "tags", full: true },
      { name: "interests", label: "Areas of interest", type: "tags", full: true },
      { name: "availability", label: "Availability", type: "text" },
      { name: "assignedEvents", label: "Assigned events", type: "relations", relation: "events", full: true },
      { name: "status", label: "Status", type: "select", options: opts(["active", "inactive"]), default: "active" },
      { name: "isDemo", label: "DEMO record", type: "checkbox" },
    ],
    columns: [
      { name: "volunteerId", label: "ID" },
      { name: "name", label: "Name" },
      { name: "city", label: "City" },
      { name: "skills", label: "Skills", format: "tags" },
      { name: "status", label: "Status", format: "badge" },
    ],
    filters: [{ name: "status", label: "Status", options: opts(["active", "inactive"]) }],
    exportable: true,
  },

  applications: {
    key: "applications", label: "Volunteer Applications", singular: "Application", module: "volunteers", labelField: "name",
    searchFields: ["name", "email", "city", "applicationId"],
    canCreate: false,
    fields: [
      { name: "name", label: "Name", type: "text", readOnly: true },
      { name: "email", label: "Email", type: "email", readOnly: true },
      { name: "phone", label: "Phone", type: "tel", readOnly: true },
      { name: "city", label: "City", type: "text", readOnly: true },
      { name: "ageGroup", label: "Age group", type: "text", readOnly: true },
      { name: "skills", label: "Skills", type: "tags", readOnly: true, full: true },
      { name: "interests", label: "Interests", type: "tags", readOnly: true, full: true },
      { name: "availability", label: "Availability", type: "text", readOnly: true },
      { name: "message", label: "Message", type: "textarea", readOnly: true, full: true },
      { name: "status", label: "Status", type: "select", options: opts(["pending", "approved", "rejected"]) },
    ],
    columns: [
      { name: "applicationId", label: "Application" },
      { name: "name", label: "Name" },
      { name: "city", label: "City" },
      { name: "interests", label: "Interests", format: "tags" },
      { name: "status", label: "Status", format: "badge" },
      { name: "createdAt", label: "Applied", format: "date" },
    ],
    filters: [{ name: "status", label: "Status", options: opts(["pending", "approved", "rejected"]) }],
    quickActions: [
      { label: "Approve", patch: { status: "approved" }, when: { status: "pending" }, tone: "green" },
      { label: "Reject", patch: { status: "rejected" }, when: { status: "pending" }, tone: "red" },
    ],
    exportable: true,
  },

  events: {
    key: "events", label: "Events", singular: "Event", module: "events", labelField: "title.en",
    searchFields: ["title.en", "title.mr", "location", "slug"], defaultSort: "-startAt",
    fields: [
      { name: "title", label: "Title", type: "ltext", required: true, full: true },
      { name: "slug", label: "URL slug", type: "text" },
      { name: "category", label: "Category", type: "relation", relation: "categories" },
      { name: "project", label: "Related project", type: "relation", relation: "projects" },
      { name: "startAt", label: "Starts", type: "datetime", required: true },
      { name: "endAt", label: "Ends", type: "datetime" },
      { name: "location", label: "Location", type: "text" },
      { name: "capacity", label: "Capacity (0 = unlimited)", type: "number", min: 0 },
      { name: "description", label: "Description", type: "lrichtext", full: true },
      { name: "coverImage", label: "Cover image", type: "image", folder: "events" },
      { name: "images", label: "Event images", type: "images", folder: "events", full: true },
      { name: "status", label: "Status", type: "select", options: opts(["scheduled", "cancelled", "completed"]), default: "scheduled" },
      { name: "registrationOpen", label: "Registration open", type: "checkbox", default: true },
      { name: "published", label: "Published", type: "checkbox", default: true },
      { name: "isDemo", label: "DEMO record", type: "checkbox" },
    ],
    columns: [
      { name: "coverImage", label: "", format: "image" },
      { name: "title", label: "Event", format: "ltext" },
      { name: "startAt", label: "Date", format: "datetime" },
      { name: "location", label: "Location" },
      { name: "registrationCount", label: "Registered" },
      { name: "status", label: "Status", format: "badge" },
    ],
    filters: [{ name: "status", label: "Status", options: opts(["scheduled", "cancelled", "completed"]) }],
    exportable: true,
    publicLink: (r) => `/en/events/${r.slug}`,
  },

  registrations: {
    key: "registrations", label: "Event Registrations", singular: "Registration", module: "events", labelField: "name",
    searchFields: ["name", "email", "phone"],
    canCreate: false,
    fields: [
      { name: "event", label: "Event", type: "relation", relation: "events", readOnly: true },
      { name: "name", label: "Name", type: "text", readOnly: true },
      { name: "email", label: "Email", type: "email", readOnly: true },
      { name: "phone", label: "Phone", type: "tel", readOnly: true },
      { name: "attendees", label: "Attendees", type: "number", readOnly: true },
      { name: "status", label: "Status", type: "select", options: opts(["registered", "attended", "cancelled"]) },
    ],
    columns: [
      { name: "event", label: "Event", format: "relation" },
      { name: "name", label: "Name" },
      { name: "email", label: "Email" },
      { name: "attendees", label: "Seats" },
      { name: "status", label: "Status", format: "badge" },
      { name: "createdAt", label: "Registered", format: "date" },
    ],
    filters: [{ name: "status", label: "Status", options: opts(["registered", "attended", "cancelled"]) }],
    quickActions: [{ label: "Mark attended", patch: { status: "attended" }, when: { status: "registered" }, tone: "green" }],
    exportable: true,
  },

  gallery: {
    key: "gallery", label: "Gallery", singular: "Media item", module: "gallery", labelField: "title.en",
    searchFields: ["title.en", "title.mr"],
    fields: [
      { name: "title", label: "Caption", type: "ltext", full: true },
      { name: "type", label: "Media type", type: "select", options: opts(["image", "video"]), default: "image" },
      { name: "url", label: "Media (upload image or video)", type: "file", required: true, folder: "gallery", full: true },
      { name: "category", label: "Category", type: "relation", relation: "categories" },
      { name: "project", label: "Project", type: "relation", relation: "projects" },
      { name: "event", label: "Event", type: "relation", relation: "events" },
      { name: "featured", label: "Featured", type: "checkbox" },
      { name: "published", label: "Published", type: "checkbox", default: true },
      { name: "isDemo", label: "DEMO record", type: "checkbox" },
    ],
    columns: [
      { name: "url", label: "", format: "image" },
      { name: "title", label: "Caption", format: "ltext" },
      { name: "type", label: "Type", format: "badge" },
      { name: "category", label: "Category", format: "relation" },
      { name: "featured", label: "Featured", format: "bool" },
    ],
    filters: [
      { name: "type", label: "Type", options: opts(["image", "video"]) },
      { name: "featured", label: "Featured", options: YESNO },
    ],
  },

  campaigns: {
    key: "campaigns", label: "Campaigns", singular: "Campaign", module: "campaigns", labelField: "title.en",
    searchFields: ["title.en", "slug"],
    fields: [
      { name: "title", label: "Title", type: "ltext", required: true, full: true },
      { name: "slug", label: "Slug", type: "text" },
      { name: "description", label: "Description", type: "ltextarea", full: true },
      { name: "project", label: "Project", type: "relation", relation: "projects" },
      { name: "donationPurpose", label: "Donation purpose", type: "select", options: opts(DONATION_PURPOSES) },
      { name: "goal", label: "Goal (₹)", type: "money", min: 0 },
      { name: "startDate", label: "Start", type: "date" },
      { name: "endDate", label: "End", type: "date" },
      { name: "active", label: "Active", type: "checkbox", default: true },
      { name: "showAnnouncement", label: "Show in announcement bar", type: "checkbox" },
      { name: "isDemo", label: "DEMO record", type: "checkbox" },
    ],
    columns: [
      { name: "title", label: "Campaign", format: "ltext" },
      { name: "goal", label: "Goal", format: "money" },
      { name: "raised", label: "Raised (verified)", format: "money" },
      { name: "endDate", label: "Ends", format: "date" },
      { name: "active", label: "Active", format: "bool" },
    ],
  },

  expenses: {
    key: "expenses", label: "Expenses", singular: "Expense", module: "expenses", labelField: "title",
    searchFields: ["title", "vendor", "expenseId"], defaultSort: "-date",
    fields: [
      { name: "title", label: "Title", type: "text", required: true },
      { name: "category", label: "Category", type: "select", options: opts(["program", "medical", "education", "food", "animal-welfare", "administration", "travel", "events", "other"]), required: true },
      { name: "project", label: "Project", type: "relation", relation: "projects" },
      { name: "amount", label: "Amount (₹)", type: "money", required: true, min: 1 },
      { name: "date", label: "Date", type: "date", required: true },
      { name: "paymentMethod", label: "Payment method", type: "select", options: opts(["bank-transfer", "cash", "cheque", "upi", "card", "other"]) },
      { name: "vendor", label: "Vendor / Payee", type: "text" },
      { name: "status", label: "Approval", type: "select", options: opts(["pending", "approved", "rejected"]), default: "pending" },
      { name: "invoiceUrl", label: "Invoice", type: "file", folder: "invoices", privateUpload: true },
      { name: "description", label: "Description", type: "textarea", full: true },
      { name: "isDemo", label: "DEMO record", type: "checkbox" },
    ],
    columns: [
      { name: "expenseId", label: "ID" },
      { name: "title", label: "Title" },
      { name: "category", label: "Category", format: "badge" },
      { name: "project", label: "Project", format: "relation" },
      { name: "amount", label: "Amount", format: "money" },
      { name: "date", label: "Date", format: "date" },
      { name: "status", label: "Approval", format: "badge" },
    ],
    filters: [
      { name: "status", label: "Approval", options: opts(["pending", "approved", "rejected"]) },
      { name: "category", label: "Category", options: opts(["program", "medical", "education", "food", "animal-welfare", "administration", "travel", "events", "other"]) },
    ],
    quickActions: [
      { label: "Approve", patch: { status: "approved" }, when: { status: "pending" }, tone: "green" },
      { label: "Reject", patch: { status: "rejected" }, when: { status: "pending" }, tone: "red" },
    ],
    exportable: true,
  },

  translations: {
    key: "translations", label: "Translations", singular: "Translation", module: "translations", labelField: "key",
    searchFields: ["key", "en", "mr"], defaultSort: "key",
    fields: [
      { name: "key", label: "Key (e.g. home.heroTitle)", type: "text", required: true, full: true },
      { name: "en", label: "English", type: "textarea", full: true },
      { name: "mr", label: "मराठी (Marathi)", type: "textarea", full: true },
      { name: "reviewed", label: "Reviewed by a human translator", type: "checkbox" },
      { name: "note", label: "Note", type: "text", full: true },
    ],
    columns: [
      { name: "key", label: "Key" },
      { name: "en", label: "English" },
      { name: "mr", label: "Marathi" },
      { name: "reviewed", label: "Reviewed", format: "bool" },
    ],
    filters: [{ name: "reviewed", label: "Reviewed", options: YESNO }],
  },

  users: {
    key: "users", label: "Users & Roles", singular: "User", module: "users", labelField: "name",
    searchFields: ["name", "email"],
    fields: [
      { name: "name", label: "Full name", type: "text", required: true },
      { name: "email", label: "Email", type: "email", required: true },
      { name: "phone", label: "Phone", type: "tel" },
      { name: "role", label: "Role", type: "select", options: opts(ROLES, ROLE_LABELS), required: true },
      { name: "password", label: "Initial password", type: "password", createOnly: true, required: true, help: "12+ chars with upper, lower and a number. Ask the user to change it after first login." },
      { name: "active", label: "Active", type: "checkbox", default: true },
    ],
    columns: [
      { name: "name", label: "Name" },
      { name: "email", label: "Email" },
      { name: "role", label: "Role", format: "role" },
      { name: "active", label: "Active", format: "bool" },
      { name: "lastLoginAt", label: "Last login", format: "datetime" },
    ],
    filters: [{ name: "role", label: "Role", options: opts(ROLES, ROLE_LABELS) }],
    canDelete: false,
    quickActions: [
      { label: "Deactivate", patch: { active: false }, when: { active: true }, tone: "red" },
      { label: "Activate", patch: { active: true }, when: { active: false }, tone: "green" },
    ],
  },

  messages: {
    key: "messages", label: "Contact Messages", singular: "Message", module: "messages", labelField: "subject",
    searchFields: ["name", "email", "subject"],
    canCreate: false,
    fields: [
      { name: "name", label: "Name", type: "text", readOnly: true },
      { name: "email", label: "Email", type: "email", readOnly: true },
      { name: "phone", label: "Phone", type: "tel", readOnly: true },
      { name: "subject", label: "Subject", type: "text", readOnly: true, full: true },
      { name: "message", label: "Message", type: "textarea", readOnly: true, full: true },
      { name: "status", label: "Status", type: "select", options: opts(["new", "read", "replied", "archived"]) },
    ],
    columns: [
      { name: "name", label: "From" },
      { name: "subject", label: "Subject" },
      { name: "status", label: "Status", format: "badge" },
      { name: "createdAt", label: "Received", format: "datetime" },
    ],
    filters: [{ name: "status", label: "Status", options: opts(["new", "read", "replied", "archived"]) }],
    quickActions: [{ label: "Mark read", patch: { status: "read" }, when: { status: "new" }, tone: "gold" }],
    exportable: true,
  },

  subscribers: {
    key: "subscribers", label: "Newsletter Subscribers", singular: "Subscriber", module: "messages", labelField: "email",
    searchFields: ["email"],
    canCreate: false,
    fields: [
      { name: "email", label: "Email", type: "email", readOnly: true },
      { name: "locale", label: "Language", type: "text", readOnly: true },
      { name: "active", label: "Subscribed", type: "checkbox" },
    ],
    columns: [
      { name: "email", label: "Email" },
      { name: "locale", label: "Lang", format: "badge" },
      { name: "active", label: "Active", format: "bool" },
      { name: "createdAt", label: "Since", format: "date" },
    ],
    exportable: true,
  },

  audit: {
    key: "audit", label: "Audit Log", singular: "Entry", module: "audit", labelField: "summary",
    searchFields: ["userEmail", "summary", "module", "action"],
    canCreate: false, canEdit: false, canDelete: false,
    fields: [],
    columns: [
      { name: "createdAt", label: "When", format: "datetime" },
      { name: "userEmail", label: "User" },
      { name: "action", label: "Action", format: "badge" },
      { name: "module", label: "Module" },
      { name: "summary", label: "Summary" },
    ],
    exportable: true,
  },
};

export const getResource = (k: string): ResourceDef | null => (RESOURCES as Record<string, ResourceDef>)[k] ?? null;
