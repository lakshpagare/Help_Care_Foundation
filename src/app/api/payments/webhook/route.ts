import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { features } from "@/lib/env";
import { Donation } from "@/models";
import { verifyWebhookSignature } from "@/services/razorpay";
import { markDonationFailed, markDonationPaid } from "@/services/donations";

type RzpEvent = {
  event: string;
  payload: { payment?: { entity: { id: string; order_id: string; amount: number; status: string; method?: string; error_code?: string; error_description?: string } } };
};

/**
 * Razorpay webhook. Signature is verified against the RAW body with RAZORPAY_WEBHOOK_SECRET.
 * Configure events: payment.captured, payment.failed, order.paid.
 */
export async function POST(req: Request) {
  if (!features.razorpay() || !process.env.RAZORPAY_WEBHOOK_SECRET) return NextResponse.json({ ok: false }, { status: 503 });
  const raw = await req.text();
  const signature = req.headers.get("x-razorpay-signature") || "";
  if (!verifyWebhookSignature(raw, signature)) return NextResponse.json({ ok: false, error: "Invalid signature" }, { status: 400 });

  let evt: RzpEvent;
  try {
    evt = JSON.parse(raw);
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const p = evt.payload.payment?.entity;
  if (!p) return NextResponse.json({ ok: true, ignored: true });

  try {
    await connectDB();
    const donation = await Donation.findOne({ razorpayOrderId: p.order_id });
    if (!donation) return NextResponse.json({ ok: true, ignored: "unknown order" });

    if ((evt.event === "payment.captured" || evt.event === "order.paid") && p.status === "captured") {
      if (p.amount !== donation.amount) {
        console.error("[webhook] amount mismatch", donation.donationId);
        return NextResponse.json({ ok: true, ignored: "amount mismatch" });
      }
      await markDonationPaid(String(donation._id), { provider: "razorpay", source: "webhook", orderId: p.order_id, paymentId: p.id, gatewayMethod: p.method });
    } else if (evt.event === "payment.failed") {
      await markDonationFailed(String(donation._id), { orderId: p.order_id, paymentId: p.id, code: p.error_code, description: p.error_description, source: "webhook" });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("[webhook] processing error", (e as Error).message);
    return NextResponse.json({ ok: false }, { status: 500 }); // Razorpay will retry
  }
}
