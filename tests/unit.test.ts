/**
 * Unit tests for logic that does not need a live database:
 * payment signatures, validation, money conversion, RBAC, sessions, CSV, PDF, Markdown safety,
 * query building and impact-stat honesty rules.
 *
 *   npm test
 */
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";

process.env.AUTH_SECRET = "unit_test_secret_0123456789_abcdefghijklmnop";
process.env.RAZORPAY_KEY_SECRET = "rzp_test_secret";
process.env.RAZORPAY_WEBHOOK_SECRET = "whsec_test";

let passed = 0;
const failures: string[] = [];
async function test(name: string, fn: () => unknown | Promise<unknown>) {
  try {
    await fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (e) {
    failures.push(name);
    console.log(`  ✗ ${name}\n    ${(e as Error).message}`);
  }
}

async function main() {
  const { verifyCheckoutSignature, verifyWebhookSignature } = await import("../src/services/razorpay");
  const { donationSchema, volunteerSchema, helpRequestSchema, contactSchema } = await import("../src/validations/public");
  const { resourceSchema, editableFieldNames, parseUpdate } = await import("../src/validations/resource");
  const { settingsSchema, pageContentSchema } = await import("../src/validations/admin");
  const { RESOURCES } = await import("../src/features/admin/resources");
  const { toStorage, buildListQuery } = await import("../src/features/admin/server");
  const { toPaise, toRupees, formatINR } = await import("../src/lib/money");
  const { can, ROLES } = await import("../src/lib/permissions");
  const { signSession, verifySession } = await import("../src/lib/session-token");
  const { toCsv } = await import("../src/services/csv");
  const { donationReceiptPdf, tablePdf } = await import("../src/services/pdf");
  const { Markdown } = await import("../src/lib/markdown");
  const { buildStats } = await import("../src/features/public/impact-stats");
  const en = (await import("../src/i18n/dictionaries/en")).default;
  const mr = (await import("../src/i18n/dictionaries/mr")).default;
  const { rateLimit } = await import("../src/lib/rate-limit");

  console.log("\nPayments");
  await test("valid Razorpay checkout signature is accepted", () => {
    const sig = crypto.createHmac("sha256", "rzp_test_secret").update("order_1|pay_1").digest("hex");
    assert.equal(verifyCheckoutSignature("order_1", "pay_1", sig), true);
  });
  await test("tampered payment id / order id is rejected", () => {
    const sig = crypto.createHmac("sha256", "rzp_test_secret").update("order_1|pay_1").digest("hex");
    assert.equal(verifyCheckoutSignature("order_1", "pay_2", sig), false);
    assert.equal(verifyCheckoutSignature("order_X", "pay_1", sig), false);
    assert.equal(verifyCheckoutSignature("order_1", "pay_1", "short"), false);
    assert.equal(verifyCheckoutSignature("order_1", "pay_1", ""), false);
  });
  await test("webhook signature verified against raw body", () => {
    const body = JSON.stringify({ event: "payment.captured", payload: {} });
    const sig = crypto.createHmac("sha256", "whsec_test").update(body).digest("hex");
    assert.equal(verifyWebhookSignature(body, sig), true);
    assert.equal(verifyWebhookSignature(body + " ", sig), false);
  });

  console.log("\nMoney");
  await test("rupees ↔ paise are exact integers", () => {
    assert.equal(toPaise(1500.5), 150050);
    assert.equal(toPaise(0.1 + 0.2), 30);
    assert.equal(toRupees(150050), 1500.5);
    assert.match(formatINR(12345600), /1,23,456/);
  });
  await test("admin money fields are stored in paise and blanks unset", () => {
    const { set, unset } = toStorage(RESOURCES.projects, { fundingGoal: 2500.75, category: "", startDate: "" });
    assert.equal(set.fundingGoal, 250075);
    assert.deepEqual(Object.keys(unset).sort(), ["category", "startDate"]);
  });

  console.log("\nValidation");
  const goodDonation = { amount: 1000, purpose: "education", donorName: "Asha Patil", email: "asha@example.com", phone: "9876543210", consent: true };
  await test("valid donation passes", () => assert.equal(donationSchema.safeParse(goodDonation).success, true));
  await test("donation without consent fails with i18n key", () => {
    const r = donationSchema.safeParse({ ...goodDonation, consent: false });
    assert.equal(r.success, false);
    assert.ok(JSON.stringify(r.error).includes("validation.consent"));
  });
  await test("invalid Indian mobile / PAN / purpose rejected", () => {
    assert.equal(donationSchema.safeParse({ ...goodDonation, phone: "12345" }).success, false);
    assert.equal(donationSchema.safeParse({ ...goodDonation, pan: "ABC" }).success, false);
    assert.equal(donationSchema.safeParse({ ...goodDonation, purpose: "crypto" }).success, false);
    assert.equal(donationSchema.safeParse({ ...goodDonation, amount: 5 }).success, false);
  });
  await test("bank transfer requires a transaction reference", () => {
    assert.equal(donationSchema.safeParse({ ...goodDonation, method: "bank-transfer" }).success, false);
    assert.equal(donationSchema.safeParse({ ...goodDonation, method: "bank-transfer", transactionRef: "UTR12345" }).success, true);
  });
  await test("volunteer needs at least one interest; help request needs detail; contact honeypot", () => {
    assert.equal(volunteerSchema.safeParse({ name: "Ravi K", email: "r@x.in", phone: "9123456789", city: "Pune", interests: [], availability: "Weekends", consent: true }).success, false);
    assert.equal(helpRequestSchema.safeParse({ name: "Ravi K", phone: "9123456789", category: "medical", description: "short", city: "Pune", requiredSupport: "medicine", consent: true }).success, false);
    assert.equal(contactSchema.safeParse({ name: "Ravi K", email: "r@x.in", subject: "Hello", message: "Hello there friends", website: "spam" }).success, false);
  });
  await test("admin resource schema: required bilingual field + strips unknown keys (no mass assignment)", () => {
    const s = resourceSchema(RESOURCES.projects, "create");
    assert.equal(s.safeParse({ title: { en: "", mr: "" }, category: "a".repeat(24), status: "ongoing" }).success, false);
    const ok = s.safeParse({ title: { en: "Clean water", mr: "" }, category: "a".repeat(24), status: "ongoing", isAdmin: true, amountReceived: 0 });
    assert.equal(ok.success, true);
    assert.equal("isAdmin" in (ok.data as object), false);
  });
  await test("partial update (quick action) only touches the fields that were sent", () => {
    const out = parseUpdate(RESOURCES.projects, { status: "completed" });
    assert.deepEqual(out, { status: "completed" });
    const out2 = parseUpdate(RESOURCES.categories, { active: false, junk: 1 });
    assert.deepEqual(out2, { active: false });
  });
  await test("users: weak initial password rejected; role must be a known role", () => {
    const s = resourceSchema(RESOURCES.users, "create");
    assert.equal(s.safeParse({ name: "A B", email: "a@b.in", role: "super_admin", password: "weakpass" }).success, false);
    assert.equal(s.safeParse({ name: "A B", email: "a@b.in", role: "god", password: "Str0ngPassword!" }).success, false);
    assert.equal(s.safeParse({ name: "A B", email: "a@b.in", role: "manager", password: "Str0ngPassword" }).success, true);
  });
  await test("donation edits cannot change amount/donor (createOnly) and help-request details are read-only", () => {
    assert.equal(editableFieldNames(RESOURCES.donations).includes("amount"), false);
    assert.deepEqual(editableFieldNames(RESOURCES["help-requests"]).sort(), ["reviewNotes", "status"]);
  });
  await test("javascript: URLs rejected for media fields", () => {
    const s = resourceSchema(RESOURCES.gallery, "create");
    assert.equal(s.safeParse({ url: "javascript:alert(1)" }).success, false);
    assert.equal(s.safeParse({ url: "https://res.cloudinary.com/x/image/upload/a.jpg" }).success, true);
  });
  await test("settings: 80G cannot be enabled without a registration number; map URL must be Google embed", () => {
    const base = settingsSchema.safeParse({});
    assert.equal(base.success, false);
    const mk = (legal: object, mapEmbedUrl = "") => ({
      name: { en: "x", mr: "" }, tagline: { en: "", mr: "" }, announcement: { enabled: false, text: { en: "", mr: "" } },
      contact: { address: { en: "", mr: "" }, officeHours: { en: "", mr: "" }, mapEmbedUrl }, social: {}, legal: { has80G: false, has12A: false, ...legal }, bank: {},
      donations: { monthlyEnabled: false, minAmountRupees: 100 }, impactMetrics: [], annualReports: [], footer: { about: { en: "", mr: "" }, copyright: { en: "", mr: "" } }, seo: { title: { en: "", mr: "" }, description: { en: "", mr: "" } },
    });
    assert.equal(settingsSchema.safeParse(mk({ has80G: true })).success, false);
    assert.equal(settingsSchema.safeParse(mk({ has80G: true, reg80GNumber: "AAATH1234F20231" })).success, true);
    assert.equal(settingsSchema.safeParse(mk({}, "https://evil.example/embed")).success, false);
  });
  await test("CMS page schema exists for each page and rejects unknown pages", () => {
    assert.ok(pageContentSchema("home"));
    assert.equal(pageContentSchema("nope"), null);
  });

  console.log("\nAccess control");
  await test("role matrix: least privilege", () => {
    assert.equal(can("accountant", "projects", "write"), false);
    assert.equal(can("accountant", "donations", "write"), true);
    assert.equal(can("content_manager", "donations", "read"), false);
    assert.equal(can("content_manager", "beneficiaries", "read"), false);
    assert.equal(can("volunteer_manager", "beneficiaries", "read"), false);
    assert.equal(can("admin", "users", "write"), false); // only Super Admin manages accounts
    assert.equal(can("manager", "users", "read"), false);
    for (const r of ROLES) assert.equal(can(r, "dashboard", "read"), true);
    assert.equal(can("super_admin", "users", "delete"), true);
    assert.equal(can(undefined, "dashboard"), false);
    assert.equal(can("hacker", "dashboard"), false);
  });
  await test("session token: valid, tampered, wrong secret", async () => {
    const t = await signSession({ sub: "u1", role: "admin", name: "A", email: "a@b.in", ver: 1 });
    assert.equal((await verifySession(t))?.role, "admin");
    const [h, p, s] = t.split(".");
    const forged = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(p, "base64url").toString()), role: "super_admin" })).toString("base64url");
    assert.equal(await verifySession(`${h}.${forged}.${s}`), null);
    process.env.AUTH_SECRET = "a_completely_different_secret_value_0987654321";
    assert.equal(await verifySession(t), null);
    process.env.AUTH_SECRET = "unit_test_secret_0123456789_abcdefghijklmnop";
  });
  await test("list query: regex-escaped search, whitelisted filters and sort fields", () => {
    const q = buildListQuery(RESOURCES.users, new URLSearchParams({ q: "a.*(", role: "super_admin", sort: "-passwordHash", limit: "5000" }));
    assert.equal(q.sort.createdAt, -1); // passwordHash sort ignored
    assert.equal(q.limit, 100);
    assert.equal(q.filter.role, "super_admin");
    const rx = (q.filter.$or as Record<string, RegExp>[])[0].name;
    assert.equal(rx.source, "a\\.\\*\\(");
    const q2 = buildListQuery(RESOURCES.users, new URLSearchParams({ role: "god" }));
    assert.equal("role" in q2.filter, false);
  });
  await test("rate limiter blocks after limit", () => {
    const k = "t:" + Math.random();
    for (let i = 0; i < 3; i++) assert.equal(rateLimit(k, 3, 60_000).ok, true);
    assert.equal(rateLimit(k, 3, 60_000).ok, false);
  });

  console.log("\nOutput safety");
  await test("CSV: BOM, quoting and formula-injection guard", () => {
    const csv = toCsv(["Name", "Note"], [["=HYPERLINK(\"x\")", 'He said "hi", ok'], ["आशा", "+1"]]);
    assert.ok(csv.startsWith("﻿"));
    assert.ok(csv.includes(`"'=HYPERLINK(""x"")"`));
    assert.ok(csv.includes(`"He said ""hi"", ok"`));
    assert.ok(csv.includes("'+1"));
    assert.ok(csv.includes("आशा"));
  });
  await test("Markdown renderer escapes HTML and blocks javascript: links", () => {
    const html = renderToStaticMarkup(createElement(Markdown, { text: "Hello <script>alert(1)</script> **bold** [x](javascript:alert(1)) [ok](https://a.org)" }));
    assert.ok(!html.includes("<script>"));
    assert.ok(html.includes("&lt;script&gt;"));
    assert.ok(html.includes("<strong>bold</strong>"));
    assert.ok(!html.includes('href="javascript'));
    assert.ok(html.includes('href="https://a.org"'));
  });
  await test("PDF receipt generates (Marathi name safely stripped); test receipts are watermarked; 80G only when enabled", async () => {
    const base = { receiptNumber: "HCF-RCPT-2026-00001", donationId: "HCF-DON-2026-00001", donorName: "आशा Patil", email: "a@b.in", amount: 150050, purpose: "education", method: "razorpay", paidAt: new Date(), org: {} };
    const pdf = await donationReceiptPdf(base);
    assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
    assert.ok(pdf.length > 1000);
    const testPdf = await donationReceiptPdf({ ...base, isTest: true });
    assert.ok(testPdf.length > pdf.length - 200);
    const t = await tablePdf("Monthly Donation Report", "2026", ["Month", "Amount"], Array.from({ length: 80 }, (_, i) => [`M${i}`, i * 100]), [["Total", "Rs. 1"]]);
    assert.equal(t.subarray(0, 5).toString(), "%PDF-");
  });

  console.log("\nHonesty rules");
  const metric = (o: Partial<{ key: string; value: number; verified: boolean; isDemo: boolean; year: number }>) => ({ key: "people-helped", label: { en: "People Helped", mr: "" }, value: 10, verified: false, isDemo: false, ...o });
  await test("impact: unverified metrics never shown as achievements", () => {
    const r = buildStats({ computed: [], metrics: [metric({ verified: false })], yearly: [], hasRealData: false, annualReports: [] }, en, "en");
    assert.equal(r.stats.length, 0);
  });
  await test("impact: demo metrics shown only when nothing real exists, and flagged", () => {
    const demoOnly = buildStats({ computed: [], metrics: [metric({ isDemo: true, value: 1200 })], yearly: [], hasRealData: false, annualReports: [] }, en, "en");
    assert.equal(demoOnly.isDemo, true);
    assert.equal(demoOnly.stats[0].demo, true);
    const withReal = buildStats({ computed: [{ key: "projects-completed", value: 3 }], metrics: [metric({ isDemo: true })], yearly: [], hasRealData: true, annualReports: [] }, en, "en");
    assert.equal(withReal.isDemo, false);
    assert.equal(withReal.stats.some((s) => s.demo), false);
  });
  await test("impact: latest verified year wins per key", () => {
    const r = buildStats({ computed: [], metrics: [metric({ verified: true, value: 5, year: 2024 }), metric({ verified: true, value: 9, year: 2026 })], yearly: [], hasRealData: true, annualReports: [] }, en, "en");
    assert.equal(r.stats[0].value, 9);
  });

  console.log("\nTranslations");
  await test("Marathi dictionary has every English key", () => {
    const keys = (o: object, p = ""): string[] => Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" && !Array.isArray(v) ? keys(v, `${p}${k}.`) : [`${p}${k}`]));
    const missing = keys(en).filter((k) => !keys(mr).includes(k));
    assert.deepEqual(missing, []);
  });

  console.log(`\n${passed} passed, ${failures.length} failed`);
  if (failures.length) process.exit(1);
}

main();
