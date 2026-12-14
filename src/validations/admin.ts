import { z, type ZodType } from "zod";
import { getCmsPage } from "@/features/cms/pages";

const L = (max = 500) => z.object({ en: z.string().trim().max(max).default(""), mr: z.string().trim().max(max).default("") });
const url = z.union([z.string().trim().regex(/^https:\/\/[^\s"'<>]+$/, "Must be an https:// URL"), z.literal("")]).optional();
const media = z.union([z.string().trim().regex(/^(https:\/\/|\/uploads\/|\/images\/)[^\s"'<>]+$/, "Invalid image"), z.literal("")]).optional();

export const settingsSchema = z.object({
  name: L(120),
  tagline: L(160),
  announcement: z.object({ enabled: z.boolean(), text: L(240), link: z.string().trim().max(300).optional() }),
  contact: z.object({
    phone: z.string().trim().max(30).optional(),
    whatsapp: z.string().trim().regex(/^(\d{10,15})?$/, "Digits only, with country code e.g. 919800000000").optional(),
    email: z.union([z.string().trim().email(), z.literal("")]).optional(),
    address: L(400),
    mapEmbedUrl: z.union([z.string().trim().regex(/^https:\/\/www\.google\.com\/maps\/embed\?[^\s"'<>]+$/, "Use the Google Maps 'Embed a map' URL"), z.literal("")]).optional(),
    officeHours: L(160),
  }),
  social: z.object({ facebook: url, instagram: url, youtube: url, x: url, linkedin: url }),
  legal: z.object({
    registrationNumber: z.string().trim().max(80).optional(),
    panNumber: z.string().trim().max(20).optional(),
    has80G: z.boolean(),
    reg80GNumber: z.string().trim().max(80).optional(),
    reg80GValidity: z.string().trim().max(80).optional(),
    has12A: z.boolean(),
  }).refine((l) => !l.has80G || (l.reg80GNumber && l.reg80GNumber.length > 3), { message: "Enter the 80G registration number to enable 80G", path: ["reg80GNumber"] }),
  bank: z.object({
    accountName: z.string().trim().max(120).optional(),
    accountNumber: z.string().trim().max(30).optional(),
    ifsc: z.union([z.string().trim().toUpperCase().regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Invalid IFSC"), z.literal("")]).optional(),
    bankName: z.string().trim().max(120).optional(),
    branch: z.string().trim().max(120).optional(),
    upiId: z.string().trim().max(80).optional(),
  }),
  donations: z.object({ monthlyEnabled: z.boolean(), minAmountRupees: z.coerce.number().int().min(10).max(100000) }),
  impactMetrics: z.array(z.object({
    key: z.string().trim().min(1).max(60),
    label: L(120),
    value: z.coerce.number().min(0).max(1e9),
    year: z.coerce.number().int().min(1990).max(2100).optional(),
    verified: z.boolean(),
    isDemo: z.boolean(),
  })).max(40),
  annualReports: z.array(z.object({ year: z.coerce.number().int().min(1990).max(2100), title: L(160), url: z.string().regex(/^(https:\/\/|\/uploads\/)[^\s"'<>]+$/, "Upload the report PDF") })).max(40),
  footer: z.object({ about: L(600), copyright: L(200) }),
  seo: z.object({ title: L(120), description: L(320), ogImage: media }),
});
export type SettingsInput = z.input<typeof settingsSchema>;

/** Build a schema for a CMS page from its definition. */
export function pageContentSchema(key: string) {
  const page = getCmsPage(key);
  if (!page) return null;
  const sections: Record<string, ZodType> = {};
  for (const s of page.sections) {
    const shape: Record<string, ZodType> = {};
    for (const f of s.fields) shape[f.name] = f.type === "image" ? media : f.type === "url" ? url : L(f.type === "ltext" ? 300 : 8000);
    sections[s.key] = z.object(shape).partial();
  }
  return z.object({
    sections: z.object(sections).partial(),
    seo: z.object({ title: L(120), description: L(320), ogImage: media }).partial().optional(),
  });
}
