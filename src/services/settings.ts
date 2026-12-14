import "server-only";
import { cache } from "react";
import { OrganizationSettings } from "@/models";
import { safeQuery, serialize } from "@/lib/db";

type L = { en: string; mr: string };
export type OrgSettings = {
  name: L;
  tagline: L;
  announcement: { enabled: boolean; text: L; link?: string };
  contact: { phone?: string; whatsapp?: string; email?: string; address: L; mapEmbedUrl?: string; officeHours: L };
  social: { facebook?: string; instagram?: string; youtube?: string; x?: string; linkedin?: string };
  legal: { registrationNumber?: string; panNumber?: string; has80G: boolean; reg80GNumber?: string; reg80GValidity?: string; has12A: boolean };
  bank: { accountName?: string; accountNumber?: string; ifsc?: string; bankName?: string; branch?: string; upiId?: string };
  donations: { monthlyEnabled: boolean; minAmountRupees: number };
  impactMetrics: { _id?: string; key: string; label: L; value: number; year?: number; verified: boolean; isDemo: boolean }[];
  annualReports: { _id?: string; year: number; title: L; url: string }[];
  footer: { about: L; copyright: L };
  seo: { title: L; description: L; ogImage?: string };
  configured: boolean;
};

const e = (en = "", mr = ""): L => ({ en, mr });

export const DEFAULT_SETTINGS: OrgSettings = {
  name: e("Help Care Foundation", "हेल्प केअर फाउंडेशन"),
  tagline: e("Together for Humanity.", "मानवतेसाठी एकत्र."),
  announcement: { enabled: false, text: e(), link: "" },
  contact: { phone: "", whatsapp: "", email: "", address: e(), mapEmbedUrl: "", officeHours: e() },
  social: {},
  legal: { has80G: false, has12A: false },
  bank: {},
  donations: { monthlyEnabled: false, minAmountRupees: 100 },
  impactMetrics: [],
  annualReports: [],
  footer: {
    about: e(
      "Help Care Foundation works across education, healthcare, senior citizen care, food support, animal welfare and family assistance.",
      "हेल्प केअर फाउंडेशन शिक्षण, आरोग्य, ज्येष्ठ नागरिक सेवा, अन्न सहाय्य, जीवदया आणि कुटुंब सहाय्य या क्षेत्रांत कार्य करते.",
    ),
    copyright: e("Help Care Foundation. All rights reserved.", "हेल्प केअर फाउंडेशन. सर्व हक्क राखीव."),
  },
  seo: {
    title: e("Help Care Foundation — Together for Humanity", "हेल्प केअर फाउंडेशन — मानवतेसाठी एकत्र"),
    description: e(
      "Help Care Foundation is a social welfare foundation serving through Education, Medical, Senior Citizen, Food, Jeev Daya and Family Support seva.",
      "हेल्प केअर फाउंडेशन — शिक्षण, वैद्यकीय, ज्येष्ठ नागरिक, अन्नदान, जीवदया आणि कुटुंब सहाय्य सेवा.",
    ),
  },
  configured: false,
};

function merge<T>(base: T, over: unknown): T {
  if (over === null || over === undefined) return base;
  if (Array.isArray(base) || typeof base !== "object" || base === null) return (over as T) ?? base;
  const out = { ...(base as Record<string, unknown>) };
  for (const [k, v] of Object.entries(over as Record<string, unknown>)) {
    if (v === undefined || v === null || v === "") continue;
    out[k] = k in out ? merge(out[k], v) : v;
  }
  return out as T;
}

/** Cached per request. Falls back to safe defaults if the DB is unavailable. */
export const getSettings = cache(async (): Promise<OrgSettings> => {
  const doc = await safeQuery(() => OrganizationSettings.findOne({ key: "main" }).lean(), null);
  if (!doc) return DEFAULT_SETTINGS;
  return { ...merge(DEFAULT_SETTINGS, serialize(doc)), configured: true };
});
