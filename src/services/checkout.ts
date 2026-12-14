import "server-only";
import crypto from "node:crypto";
import { Donation, Project, nextId } from "@/models";
import { HttpError, ok, parseBody } from "@/lib/api";
import { features, env } from "@/lib/env";
import { toPaise } from "@/lib/money";
import { donationSchema } from "@/validations/public";
import { createOrder } from "./razorpay";
import { getSettings } from "./settings";
import { notify } from "./audit";
import { sendEmail, notifyAdminByEmail } from "./email";

export async function startDonation(req: Request, ip: string) {
  const input = await parseBody(req, donationSchema);
  const settings = await getSettings();
  if (input.amount < settings.donations.minAmountRupees) throw new HttpError(422, "validation.amountMin");
  if (input.frequency === "monthly" && !settings.donations.monthlyEnabled) throw new HttpError(422, "Monthly giving is not enabled yet.");

  let projectId: string | undefined;
  if (input.project) {
    const p = await Project.findOne({ _id: input.project, published: true }).select("_id").lean();
    if (!p) throw new HttpError(422, "Selected project is not available");
    projectId = String(p._id);
  }

  const amount = toPaise(input.amount);
  const donationId = await nextId("DON", { yearly: true });
  const base = {
    donationId,
    donorName: input.donorName,
    email: input.email,
    phone: input.phone || undefined,
    pan: settings.legal.has80G ? input.pan || undefined : undefined,
    message: input.message,
    anonymous: input.anonymous,
    amount,
    purpose: input.purpose,
    project: projectId,
    frequency: input.frequency,
    consent: true,
  };

  /* Bank transfer pledge — stays PENDING until an accountant confirms receipt. */
  if (input.method === "bank-transfer") {
    await Donation.create({ ...base, method: "bank-transfer", status: "pending", transactionRef: input.transactionRef });
    await notify({ type: "donation", title: "Bank transfer to confirm", message: `${input.donorName} · ₹${input.amount} · ref ${input.transactionRef}`, link: "/admin/donations?status=pending", module: "donations" });
    await notifyAdminByEmail("Bank transfer donation awaiting confirmation", [`${input.donorName} (${input.email})`, `Amount: ₹${input.amount}`, `Reference: ${input.transactionRef}`, `Donation ID: ${donationId}`]);
    await sendEmail({
      to: input.email,
      subject: `We received your bank transfer details — ${donationId}`,
      title: "Thank you — confirmation pending",
      paragraphs: [`Dear ${input.donorName},`, `Thank you for your transfer of ₹${input.amount}. Our accounts team will verify it against reference ${input.transactionRef} and email your receipt once confirmed.`],
    });
    return ok({ mode: "bank-transfer", donationId, status: "pending" }, { status: 201 });
  }

  if (features.razorpay()) {
    const d = await Donation.create({ ...base, method: "razorpay", status: "created" });
    try {
      const order = await createOrder(amount, donationId, { donationId, purpose: input.purpose });
      await Donation.updateOne({ _id: d._id }, { $set: { razorpayOrderId: order.id } });
      return ok({
        mode: "razorpay",
        donationId,
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId: env.razorpay.keyId,
        prefill: { name: input.donorName, email: input.email, contact: input.phone || "" },
      }, { status: 201 });
    } catch {
      await Donation.updateOne({ _id: d._id }, { $set: { status: "failed", notes: "Gateway order creation failed" } });
      throw new HttpError(502, "Payment gateway is unavailable. Please try again or use bank transfer.");
    }
  }

  if (features.testPayments()) {
    const d = await Donation.create({ ...base, method: "test", status: "created", isTest: true, razorpayOrderId: `test_order_${crypto.randomBytes(8).toString("hex")}`, notes: `Test-mode simulation from ${ip}` });
    return ok({ mode: "test", donationId, orderId: d.razorpayOrderId, amount }, { status: 201 });
  }

  throw new HttpError(503, "Online payments are not configured yet. Please use bank transfer.");
}
