export const LOCALES = ["en", "mr"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "hcf_locale";

export function isLocale(v: string | undefined | null): v is Locale {
  return !!v && (LOCALES as readonly string[]).includes(v);
}

export const SITE = {
  name: "Help Care Foundation",
  nameMr: "हेल्प केअर फाउंडेशन",
  tagline: "Together for Humanity.",
  taglineMr: "मानवतेसाठी एकत्र.",
  url: process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
};

/** Default seva categories. Seeded into the DB; the DB copy is what admins edit. */
export const DEFAULT_SEVA = [
  { slug: "education", icon: "GraduationCap", purpose: "education" },
  { slug: "senior-citizen", icon: "HeartHandshake", purpose: "senior-citizen" },
  { slug: "medical", icon: "Stethoscope", purpose: "medical" },
  { slug: "food-donation", icon: "Soup", purpose: "food" },
  { slug: "jeev-daya", icon: "PawPrint", purpose: "jeev-daya" },
  { slug: "family-support", icon: "Home", purpose: "general" },
  { slug: "other-social-work", icon: "Sprout", purpose: "general" },
] as const;

export const DONATION_PURPOSES = [
  "general",
  "education",
  "medical",
  "senior-citizen",
  "food",
  "jeev-daya",
] as const;
export type DonationPurpose = (typeof DONATION_PURPOSES)[number];

export const SUGGESTED_AMOUNTS_RUPEES = [500, 1000, 2500, 5000, 10000];

export const PROJECT_STATUSES = ["upcoming", "ongoing", "completed", "paused"] as const;
export const ASSISTANCE_STATUSES = ["pending", "approved", "in-progress", "completed", "rejected"] as const;
