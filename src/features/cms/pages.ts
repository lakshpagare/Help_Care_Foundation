/** CMS page definitions (client-safe). Each section field is bilingual unless type=image/url. */
export type CmsFieldType = "ltext" | "ltextarea" | "llines" | "image" | "url";
export type CmsField = { name: string; label: string; type: CmsFieldType; help?: string };
export type CmsSection = { key: string; label: string; fields: CmsField[] };
export type CmsPage = { key: string; label: string; path: string; sections: CmsSection[] };

export const CMS_PAGES: CmsPage[] = [
  {
    key: "home", label: "Homepage", path: "/",
    sections: [
      { key: "hero", label: "Hero", fields: [
        { name: "eyebrow", label: "Small heading", type: "ltext" },
        { name: "title", label: "Headline", type: "ltext" },
        { name: "subtitle", label: "Supporting description", type: "ltextarea" },
        { name: "image", label: "Hero image (landscape, ≥ 2000px wide)", type: "image" },
      ] },
      { key: "about", label: "About section", fields: [
        { name: "title", label: "Title", type: "ltext" },
        { name: "body", label: "Text", type: "ltextarea" },
        { name: "image", label: "Image", type: "image" },
      ] },
      { key: "volunteerCta", label: "Volunteer call-to-action", fields: [
        { name: "title", label: "Title", type: "ltext" },
        { name: "body", label: "Text", type: "ltextarea" },
        { name: "image", label: "Background image", type: "image" },
      ] },
      { key: "donateCta", label: "Donation call-to-action", fields: [
        { name: "title", label: "Title", type: "ltext" },
        { name: "body", label: "Text", type: "ltextarea" },
      ] },
      { key: "testimonials", label: "Testimonials (only real, consented quotes)", fields: [
        { name: "items", label: "One per line: Quote | Name | Role", type: "llines", help: "Leave empty to hide the section. Only publish genuine testimonials with permission." },
      ] },
    ],
  },
  {
    key: "about", label: "About Us", path: "/about",
    sections: [
      { key: "intro", label: "Introduction", fields: [
        { name: "title", label: "Title", type: "ltext" },
        { name: "body", label: "Introduction", type: "ltextarea" },
        { name: "image", label: "Image", type: "image" },
      ] },
      { key: "founder", label: "Founder profile", fields: [
        { name: "name", label: "Founder name", type: "ltext" },
        { name: "role", label: "Designation", type: "ltext" },
        { name: "bio", label: "Biography", type: "ltextarea" },
        { name: "message", label: "Founder's message", type: "ltextarea" },
        { name: "photo", label: "Photo (portrait)", type: "image" },
      ] },
      { key: "story", label: "Our story", fields: [{ name: "body", label: "Story", type: "ltextarea" }] },
      { key: "vision", label: "Vision & mission", fields: [
        { name: "vision", label: "Vision", type: "ltextarea" },
        { name: "mission", label: "Mission", type: "ltextarea" },
      ] },
      { key: "values", label: "Core values", fields: [{ name: "items", label: "One per line: Value | Short description", type: "llines" }] },
      { key: "objectives", label: "Objectives", fields: [{ name: "items", label: "One objective per line", type: "llines" }] },
      { key: "journey", label: "Our journey", fields: [{ name: "items", label: "One per line: Year | Milestone", type: "llines", help: "Only real milestones." }] },
      { key: "why", label: "Why choose us", fields: [{ name: "items", label: "One per line: Title | Description", type: "llines" }] },
    ],
  },
  {
    key: "impact", label: "Our Impact", path: "/impact",
    sections: [{ key: "intro", label: "Introduction", fields: [{ name: "title", label: "Title", type: "ltext" }, { name: "body", label: "Text", type: "ltextarea" }] }],
  },
  {
    key: "donate", label: "Donate", path: "/donate",
    sections: [{ key: "intro", label: "Introduction", fields: [{ name: "title", label: "Title", type: "ltext" }, { name: "body", label: "Text", type: "ltextarea" }, { name: "image", label: "Side image", type: "image" }] }],
  },
];

export const getCmsPage = (key: string) => CMS_PAGES.find((p) => p.key === key) ?? null;
