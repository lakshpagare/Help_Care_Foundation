import crypto from "node:crypto";
import { HttpError, ok, parseBody, publicRoute } from "@/lib/api";
import { features } from "@/lib/env";
import { Donation } from "@/models";
import { verifyPaymentSchema } from "@/validations/public";
import { fetchPayment, verifyCheckoutSignature } from "@/services/razorpay";
import { markDonationFailed, markDonationPaid } from "@/services/donations";

/**
 * Server-side payment verification. A donation becomes PAID only if:
 *  - the HMAC signature (order_id|payment_id) matches our key secret, AND
 *  - the order id belongs to this donation, AND
 *  - the gateway confirms the payment is captured for the exact amount.
 * Idempotent: repeated calls (or a concurrent webhook) cannot double-count.
 */
export const POST = publicRoute({ name: "verify", limit: 15 }, async (req) => {
  const body = await parseBody(req, verifyPaymentSchema);
  const donation = await Donation.findOne({ donationId: body.donationId }).select("+receiptToken");
  if (!donation) throw new HttpError(404, "Donation not found");

  const result = (d: typeof donation) =>
    ok({ status: d.status, donationId: d.donationId, receiptNumber: d.receiptNumber, receiptToken: d.status === "paid" ? d.receiptToken : undefined, isTest: d.isTest, amount: d.amount });

  if (donation.status === "paid") return result(donation);

  /* ── Labelled TEST simulation (only when Razorpay is not configured) ── */
  if (body.test) {
    if (!donation.isTest || donation.method !== "test" || !features.testPayments()) throw new HttpError(400, "Test mode is not available for this donation");
    if (body.testOutcome === "failure") {
      await markDonationFailed(String(donation._id), { orderId: donation.razorpayOrderId ?? undefined, source: "test", description: "Simulated failure" });
      return ok({ status: "failed", donationId: donation.donationId, isTest: true });
    }
    const { donation: d } = await markDonationPaid(String(donation._id), { provider: "test", source: "test", orderId: donation.razorpayOrderId ?? undefined, paymentId: `test_pay_${crypto.randomBytes(8).toString("hex")}` });
    return result(d!);
  }

  /* ── Real Razorpay verification ── */
  if (donation.method !== "razorpay" || !features.razorpay()) throw new HttpError(400, "Invalid payment method");
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = body;
  if (!orderId || !paymentId || !signature) throw new HttpError(422, "Missing payment details");
  if (orderId !== donation.razorpayOrderId) throw new HttpError(400, "Order mismatch");
  if (!verifyCheckoutSignature(orderId, paymentId, signature)) {
    await markDonationFailed(String(donation._id), { orderId, paymentId, source: "checkout-verify", code: "SIGNATURE_MISMATCH" });
    throw new HttpError(400, "Payment verification failed");
  }

  const payment = await fetchPayment(paymentId);
  if (payment.order_id !== orderId || payment.amount !== donation.amount) throw new HttpError(400, "Payment does not match the donation");
  if (payment.status !== "captured") {
    // authorized-but-not-captured: leave as created; webhook (payment.captured) will finalise.
    return ok({ status: "processing", donationId: donation.donationId });
  }
  const { donation: d } = await markDonationPaid(String(donation._id), { provider: "razorpay", source: "checkout-verify", orderId, paymentId, gatewayMethod: payment.method });
  return result(d!);
});
