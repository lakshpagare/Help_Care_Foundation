import "server-only";
import crypto from "node:crypto";
import { Campaign, Donation, Payment, Project, nextId } from "@/models";
import { donationReceiptPdf } from "./pdf";
import { getSettings } from "./settings";
import { sendEmail, notifyAdminByEmail } from "./email";
import { notify } from "./audit";
import { formatINR } from "@/lib/money";
import { env } from "@/lib/env";

type PaidInfo = {
  provider: "razorpay" | "test" | "manual";
  source: "checkout-verify" | "webhook" | "admin" | "test";
  orderId?: string;
  paymentId?: string;
  gatewayMethod?: string;
};

/**
 * Idempotently transition a donation to PAID. The conditional update guarantees that
 * concurrent callers (checkout verify + webhook) can only succeed once, so totals,
 * receipts and emails are never duplicated.
 */
export async function markDonationPaid(donationObjectId: string, info: PaidInfo) {
  const receiptToken = crypto.randomBytes(24).toString("base64url");
  const updated = await Donation.findOneAndUpdate(
    { _id: donationObjectId, status: { $in: ["created", "pending", "failed"] } },
    {
      $set: {
        status: "paid",
        paidAt: new Date(),
        receiptToken,
        ...(info.paymentId ? { razorpayPaymentId: info.paymentId } : {}),
      },
    },
    { new: true },
  ).select("+receiptToken");

  if (!updated) {
    // already paid (or refunded) — return current state, do nothing else
    return { donation: await Donation.findById(donationObjectId).select("+receiptToken"), changed: false };
  }
  // Receipt numbers are allocated only after the winning transition → gap-free sequence.
  updated.receiptNumber = await nextId("RCPT", { yearly: true });
  await Donation.updateOne({ _id: updated._id }, { $set: { receiptNumber: updated.receiptNumber } });

  await Payment.create({
    donation: updated._id,
    provider: info.provider,
    orderId: info.orderId,
    paymentId: info.paymentId,
    amount: updated.amount,
    status: "captured",
    method: info.gatewayMethod,
    source: info.source,
    isTest: updated.isTest,
  }).catch((e) => {
    if (e?.code !== 11000) throw e; // duplicate payment log is harmless
  });

  // Only real money moves public totals.
  if (!updated.isTest && !updated.isDemo) {
    if (updated.project) await Project.updateOne({ _id: updated.project }, { $inc: { amountReceived: updated.amount } });
    if (updated.campaign) await Campaign.updateOne({ _id: updated.campaign }, { $inc: { raised: updated.amount } });
  }

  await afterPaid(updated).catch((e) => console.error("[donation] post-payment tasks failed", e));
  return { donation: updated, changed: true };
}

async function afterPaid(d: InstanceType<typeof Donation>) {
  const pdf = await buildReceipt(d);
  const amount = formatINR(d.amount);
  const receiptUrl = `${env.appUrl}/api/donations/${d.donationId}/receipt?token=${d.receiptToken}`;
  await sendEmail({
    to: d.email,
    subject: d.isTest ? `[TEST] Donation simulation ${d.donationId}` : `Thank you for your donation — ${d.receiptNumber}`,
    title: d.isTest ? "Test mode — no money was received" : "Thank you for your kindness",
    paragraphs: [
      `Dear ${d.donorName},`,
      d.isTest
        ? `This was a TEST-MODE simulation of a ${amount} donation. No payment was processed.`
        : `We have received your donation of ${amount}. Your receipt number is ${d.receiptNumber}.`,
      `Your receipt is attached and can also be downloaded at: ${receiptUrl}`,
      "With gratitude, Help Care Foundation",
    ],
    attachments: [{ filename: `${d.receiptNumber}.pdf`, content: pdf }],
  });
  await notify({
    type: "donation",
    title: `${d.isTest ? "[TEST] " : ""}Donation received: ${amount}`,
    message: `${d.anonymous ? "Anonymous donor" : d.donorName} · ${d.purpose}`,
    link: "/admin/donations",
    module: "donations",
  });
  if (!d.isTest) await notifyAdminByEmail(`New donation ${amount}`, [`${d.donorName} (${d.email})`, `Purpose: ${d.purpose}`, `Donation ID: ${d.donationId}`]);
}

export async function buildReceipt(d: InstanceType<typeof Donation>) {
  const s = await getSettings();
  return donationReceiptPdf({
    receiptNumber: d.receiptNumber || "PENDING",
    donationId: d.donationId,
    donorName: d.donorName,
    email: d.email,
    phone: d.phone ?? undefined,
    pan: d.pan ?? undefined,
    amount: d.amount,
    purpose: d.purpose,
    method: d.method === "razorpay" ? "Online (Razorpay)" : d.method,
    transactionId: d.razorpayPaymentId || d.transactionRef || undefined,
    paidAt: d.paidAt || new Date(),
    isTest: d.isTest,
    org: {
      address: s.contact.address.en,
      email: s.contact.email,
      phone: s.contact.phone,
      registrationNumber: s.legal.registrationNumber,
      panNumber: s.legal.panNumber,
      has80G: s.legal.has80G,
      reg80GNumber: s.legal.reg80GNumber,
      reg80GValidity: s.legal.reg80GValidity,
    },
  });
}

export async function markDonationFailed(donationObjectId: string, info: { orderId?: string; paymentId?: string; code?: string; description?: string; source: "checkout-verify" | "webhook" | "test" }) {
  await Donation.updateOne({ _id: donationObjectId, status: { $in: ["created", "pending"] } }, { $set: { status: "failed" } });
  await Payment.create({
    donation: donationObjectId,
    provider: info.source === "test" ? "test" : "razorpay",
    orderId: info.orderId,
    paymentId: info.paymentId,
    amount: 0,
    status: "failed",
    source: info.source,
    errorCode: info.code,
    errorDescription: info.description?.slice(0, 300),
  }).catch(() => undefined);
}
