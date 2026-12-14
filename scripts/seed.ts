/**
 * Database setup + demo data.
 *
 *   npm run setup   → base data only: roles, seva categories, default settings (safe for production)
 *   npm run seed    → base data + clearly-labelled DEMO records for local exploration
 *   npm run seed -- --clear-demo   → remove every DEMO record (run before going live)
 *
 * DEMO records carry isDemo:true, are badged "DEMO" on the website and are excluded from
 * every financial total, report and impact figure.
 */
import { connect, disconnect } from "./_env";
import { Role } from "../src/models/Role";
import { SevaCategory, Project, Event, EventRegistration, Gallery, Campaign } from "../src/models/content";
import { Donation, Expense } from "../src/models/finance";
import { Beneficiary, AssistanceRecord, Volunteer, VolunteerApplication } from "../src/models/people";
import { OrganizationSettings } from "../src/models/system";
import { Counter } from "../src/models/_shared";
import { ROLES, ROLE_LABELS, ROLE_PERMISSIONS } from "../src/lib/permissions";
import { SEVA_CONTENT } from "../src/config/content";

const args = process.argv.slice(2);
const baseOnly = args.includes("--base-only");
const clearDemo = args.includes("--clear-demo");
const day = 86_400_000;
const L = (en: string, mr: string) => ({ en, mr });
const img = (n: string) => `/images/demo/demo-${n}.webp`;

async function base() {
  for (const key of ROLES) {
    await Role.updateOne(
      { key },
      { $set: { key, name: ROLE_LABELS[key], description: `${ROLE_LABELS[key]} role`, permissions: Object.entries(ROLE_PERMISSIONS[key]).map(([module, actions]) => ({ module, actions })) } },
      { upsert: true },
    );
  }
  console.log(`✔ ${ROLES.length} roles`);

  for (const c of SEVA_CONTENT) {
    await SevaCategory.updateOne({ slug: c.slug }, { $setOnInsert: { ...c, active: true } }, { upsert: true });
  }
  console.log(`✔ ${SEVA_CONTENT.length} seva categories (existing ones left untouched)`);

  await OrganizationSettings.updateOne(
    { key: "main" },
    {
      $setOnInsert: {
        key: "main",
        name: L("Help Care Foundation", "हेल्प केअर फाउंडेशन"),
        tagline: L("Together for Humanity.", "मानवतेसाठी एकत्र."),
        announcement: { enabled: false, text: L("", ""), link: "" },
        contact: { phone: "", whatsapp: "", email: "", address: L("", ""), mapEmbedUrl: "", officeHours: L("", "") },
        legal: { has80G: false, has12A: false },
        donations: { monthlyEnabled: false, minAmountRupees: 100 },
        impactMetrics: [],
        annualReports: [],
      },
    },
    { upsert: true },
  );
  console.log("✔ organisation settings (contact details intentionally blank — fill them in Admin › Settings)");
}

async function removeDemo() {
  const demoEvents = await Event.find({ isDemo: true }).select("_id").lean();
  await EventRegistration.deleteMany({ event: { $in: demoEvents.map((e) => e._id) } });
  const models = [Project, Event, Gallery, Campaign, Donation, Expense, Beneficiary, AssistanceRecord, Volunteer, VolunteerApplication];
  for (const m of models) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const r = await (m as any).deleteMany({ isDemo: true });
    console.log(`  – ${m.modelName}: ${r.deletedCount} demo records removed`);
  }
  await OrganizationSettings.updateOne({ key: "main" }, { $pull: { impactMetrics: { isDemo: true } } });
  console.log("✔ demo data cleared");
}

async function demo() {
  if (await Project.exists({ isDemo: true })) {
    console.log("ℹ demo data already present — skipping (use --clear-demo first to regenerate)");
    return;
  }
  const cats = Object.fromEntries((await SevaCategory.find().lean()).map((c) => [c.slug, c._id]));
  const now = Date.now();

  const projects = await Project.insertMany([
    { slug: "demo-scholarships-for-girls", title: L("[DEMO] Scholarships for Girls", "[नमुना] मुलींसाठी शिष्यवृत्ती"), summary: L("Sample project showing how scholarships for secondary school girls could be presented.", "माध्यमिक शाळेतील मुलींच्या शिष्यवृत्तीचा नमुना प्रकल्प."), description: L("This is **demo content** created by the seed script.\n\nReplace it with a real project from Admin › Projects. Describe the need, the plan, who benefits and how funds will be used.", "हा **नमुना मजकूर** आहे. प्रशासन › प्रकल्प मधून खरा प्रकल्प भरा."), category: cats["education"], coverImage: img("education"), images: [img("education"), img("community")], location: "Demo location", status: "ongoing", startDate: new Date(now - 90 * day), fundingGoal: 50_000_000, amountReceived: 0, beneficiaryCount: 0, beneficiaryInfo: L("Demo: describe beneficiaries in aggregate only — never personal details.", "नमुना: लाभार्थींची एकत्रित माहिती लिहा."), featured: true, isDemo: true },
    { slug: "demo-monthly-health-camp", title: L("[DEMO] Monthly Health Camp", "[नमुना] मासिक आरोग्य शिबीर"), summary: L("Sample medical seva project for layout preview.", "मांडणी पाहण्यासाठी नमुना वैद्यकीय प्रकल्प."), description: L("Demo description for a recurring health camp.", "नमुना वर्णन."), category: cats["medical"], coverImage: img("medical"), location: "Demo location", status: "upcoming", startDate: new Date(now + 20 * day), fundingGoal: 20_000_000, featured: true, isDemo: true },
    { slug: "demo-ration-kits", title: L("[DEMO] Ration Kits for Families", "[नमुना] कुटुंबांसाठी धान्य किट"), summary: L("Sample food donation project.", "नमुना अन्नदान प्रकल्प."), description: L("Demo description.", "नमुना वर्णन."), category: cats["food-donation"], coverImage: img("food"), location: "Demo location", status: "ongoing", startDate: new Date(now - 30 * day), fundingGoal: 30_000_000, featured: true, isDemo: true },
    { slug: "demo-elder-companionship", title: L("[DEMO] Elder Companionship Visits", "[नमुना] ज्येष्ठांना सोबत"), summary: L("Sample senior citizen seva project.", "नमुना ज्येष्ठ नागरिक प्रकल्प."), description: L("Demo description.", "नमुना वर्णन."), category: cats["senior-citizen"], coverImage: img("senior-citizen"), status: "completed", startDate: new Date(now - 300 * day), endDate: new Date(now - 60 * day), isDemo: true },
    { slug: "demo-summer-water-points", title: L("[DEMO] Summer Water Points for Birds", "[नमुना] पक्ष्यांसाठी पाणपोई"), summary: L("Sample Jeev Daya project.", "नमुना जीवदया प्रकल्प."), description: L("Demo description.", "नमुना वर्णन."), category: cats["jeev-daya"], coverImage: img("jeev-daya"), status: "paused", isDemo: true },
    { slug: "demo-family-relief", title: L("[DEMO] Family Relief Support", "[नमुना] कुटुंब मदत"), summary: L("Sample family support project.", "नमुना कुटुंब सहाय्य प्रकल्प."), description: L("Demo description.", "नमुना वर्णन."), category: cats["family-support"], coverImage: img("family"), status: "ongoing", fundingGoal: 10_000_000, isDemo: true },
  ]);
  console.log(`✔ ${projects.length} demo projects`);

  const events = await Event.insertMany([
    { slug: "demo-health-check-up-camp", title: L("[DEMO] Free Health Check-up Camp", "[नमुना] मोफत आरोग्य तपासणी शिबीर"), description: L("Demo event. Replace from Admin › Events.", "नमुना कार्यक्रम."), category: cats["medical"], project: projects[1]._id, coverImage: img("medical"), startAt: new Date(now + 14 * day), endAt: new Date(now + 14 * day + 5 * 3600_000), location: "Demo venue", capacity: 150, isDemo: true },
    { slug: "demo-tree-plantation-drive", title: L("[DEMO] Tree Plantation Drive", "[नमुना] वृक्षारोपण मोहीम"), description: L("Demo event.", "नमुना कार्यक्रम."), category: cats["other-social-work"], coverImage: img("community"), startAt: new Date(now + 30 * day), location: "Demo venue", isDemo: true },
    { slug: "demo-school-kit-distribution", title: L("[DEMO] School Kit Distribution", "[नमुना] शालेय साहित्य वाटप"), description: L("Demo past event.", "नमुना मागील कार्यक्रम."), category: cats["education"], project: projects[0]._id, coverImage: img("education"), startAt: new Date(now - 40 * day), location: "Demo venue", status: "completed", registrationOpen: false, isDemo: true },
    { slug: "demo-volunteer-orientation", title: L("[DEMO] Volunteer Orientation", "[नमुना] स्वयंसेवक परिचय सत्र"), description: L("Demo event.", "नमुना कार्यक्रम."), coverImage: img("volunteers"), startAt: new Date(now + 7 * day), location: "Demo venue", capacity: 40, isDemo: true },
  ]);
  console.log(`✔ ${events.length} demo events`);

  const gNames = ["education", "senior-citizen", "medical", "food", "jeev-daya", "family", "volunteers", "community"];
  const gCat = ["education", "senior-citizen", "medical", "food-donation", "jeev-daya", "family-support", "other-social-work", "other-social-work"];
  await Gallery.insertMany(gNames.map((n, i) => ({ title: L(`[DEMO] ${n.replace("-", " ")} — replace with a real photo`, "[नमुना] खरे छायाचित्र अपलोड करा"), type: "image", url: img(n), width: 1600, height: 1000, category: cats[gCat[i]], featured: i < 4, isDemo: true })));
  console.log(`✔ ${gNames.length} demo gallery items`);

  await Campaign.create({ slug: "demo-back-to-school", title: L("[DEMO] Back to School Campaign", "[नमुना] शाळेकडे परत मोहीम"), description: L("Demo campaign.", "नमुना मोहीम."), project: projects[0]._id, donationPurpose: "education", goal: 25_000_000, active: true, isDemo: true });

  const vols = await Volunteer.insertMany([
    { volunteerId: "HCF-VOL-DEMO-1", name: "Demo Volunteer One", email: "volunteer1@example.com", phone: "9000000001", city: "Demo City", skills: ["Teaching"], interests: ["Education Seva"], availability: "Weekends", assignedEvents: [events[0]._id], isDemo: true },
    { volunteerId: "HCF-VOL-DEMO-2", name: "Demo Volunteer Two", email: "volunteer2@example.com", phone: "9000000002", city: "Demo City", skills: ["Medical / Nursing"], interests: ["Medical Seva"], availability: "Flexible", isDemo: true },
    { volunteerId: "HCF-VOL-DEMO-3", name: "Demo Volunteer Three", email: "volunteer3@example.com", phone: "9000000003", city: "Demo Town", skills: ["Cooking", "Driving"], interests: ["Food & Donation"], availability: "Evenings", isDemo: true },
  ]);
  await VolunteerApplication.insertMany([
    { applicationId: "HCF-VAP-DEMO-1", name: "Demo Applicant A", email: "applicant.a@example.com", phone: "9000000011", city: "Demo City", skills: ["Photography"], interests: ["Jeev Daya"], availability: "Weekends", consent: true, isDemo: true },
    { applicationId: "HCF-VAP-DEMO-2", name: "Demo Applicant B", email: "applicant.b@example.com", phone: "9000000012", city: "Demo Town", skills: ["Accounting"], interests: ["Family Support"], availability: "Flexible", consent: true, isDemo: true },
  ]);
  console.log(`✔ ${vols.length} demo volunteers, 2 demo applications`);

  const bens = await Beneficiary.insertMany([
    { beneficiaryId: "HCF-BEN-DEMO-1", name: "Fictional Beneficiary 1", category: cats["education"], city: "Demo City", verificationStatus: "verified", householdSize: 4, notes: "Fictional demo record.", isDemo: true },
    { beneficiaryId: "HCF-BEN-DEMO-2", name: "Fictional Beneficiary 2", category: cats["medical"], city: "Demo Town", verificationStatus: "pending", isDemo: true },
    { beneficiaryId: "HCF-BEN-DEMO-3", name: "Fictional Beneficiary 3", category: cats["senior-citizen"], city: "Demo City", verificationStatus: "verified", isDemo: true },
    { beneficiaryId: "HCF-BEN-DEMO-4", name: "Fictional Beneficiary 4", category: cats["food-donation"], city: "Demo Village", verificationStatus: "unverified", isDemo: true },
  ]);
  await AssistanceRecord.insertMany([
    { recordId: "HCF-AST-DEMO-1", beneficiary: bens[0]._id, project: projects[0]._id, category: cats["education"], assistanceType: "School fees (demo)", amount: 1_200_000, date: new Date(now - 20 * day), method: "bank-transfer", status: "completed", isDemo: true },
    { recordId: "HCF-AST-DEMO-2", beneficiary: bens[1]._id, category: cats["medical"], assistanceType: "Medicines (demo)", amount: 350_000, date: new Date(now - 5 * day), method: "in-kind", status: "in-progress", isDemo: true },
    { recordId: "HCF-AST-DEMO-3", beneficiary: bens[3]._id, project: projects[2]._id, category: cats["food-donation"], assistanceType: "Ration kit (demo)", quantity: 2, date: new Date(now - 2 * day), method: "in-kind", status: "pending", isDemo: true },
  ]);
  console.log(`✔ ${bens.length} fictional demo beneficiaries, 3 assistance records`);

  const purposes = ["education", "medical", "food", "general", "jeev-daya", "senior-citizen"] as const;
  await Donation.insertMany(
    Array.from({ length: 8 }, (_, i) => ({
      donationId: `HCF-DON-DEMO-${i + 1}`, receiptNumber: `HCF-RCPT-DEMO-${i + 1}`, donorName: `Demo Donor ${i + 1}`, email: `donor${i + 1}@example.com`,
      amount: [100_000, 250_000, 50_000, 500_000, 200_000, 1_000_000, 75_000, 150_000][i], purpose: purposes[i % purposes.length],
      method: i % 3 === 0 ? "bank-transfer" : "razorpay", status: i === 7 ? "pending" : "paid", paidAt: i === 7 ? undefined : new Date(now - i * 25 * day),
      consent: true, isDemo: true, notes: "DEMO record — excluded from all totals",
    })),
  );
  await Expense.insertMany([
    { expenseId: "HCF-EXP-DEMO-1", title: "Demo: notebooks & stationery", category: "education", project: projects[0]._id, amount: 800_000, date: new Date(now - 15 * day), paymentMethod: "bank-transfer", status: "approved", isDemo: true },
    { expenseId: "HCF-EXP-DEMO-2", title: "Demo: medicines purchase", category: "medical", project: projects[1]._id, amount: 450_000, date: new Date(now - 8 * day), paymentMethod: "upi", status: "pending", isDemo: true },
    { expenseId: "HCF-EXP-DEMO-3", title: "Demo: grain for ration kits", category: "food", project: projects[2]._id, amount: 1_250_000, date: new Date(now - 3 * day), paymentMethod: "cheque", status: "approved", isDemo: true },
  ]);
  console.log("✔ 8 demo donations, 3 demo expenses (all excluded from totals)");

  await OrganizationSettings.updateOne(
    { key: "main" },
    { $push: { impactMetrics: { $each: [
      { key: "people-helped", label: L("People Helped", "मदत मिळालेल्या व्यक्ती"), value: 1200, year: new Date().getFullYear(), verified: false, isDemo: true },
      { key: "students-supported", label: L("Students Supported", "मदत मिळालेले विद्यार्थी"), value: 150, year: new Date().getFullYear(), verified: false, isDemo: true },
      { key: "medical-camps", label: L("Medical Camps", "वैद्यकीय शिबिरे"), value: 24, year: new Date().getFullYear(), verified: false, isDemo: true },
      { key: "food-kits", label: L("Food Kits Distributed", "वाटप केलेली अन्न किट"), value: 800, year: new Date().getFullYear(), verified: false, isDemo: true },
    ] } } },
  );
  console.log("✔ 4 DEMO impact metrics (shown with a DEMO badge until real verified figures exist)");
}

async function main() {
  await connect();
  if (clearDemo) await removeDemo();
  else {
    await base();
    if (!baseOnly) await demo();
  }
  // make sure counters exist
  await Counter.init();
  console.log("Done.");
}

main()
  .catch((e) => { console.error("✖", e); process.exitCode = 1; })
  .finally(disconnect);
