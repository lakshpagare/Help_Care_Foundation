import "server-only";
import crypto from "node:crypto";
import { env } from "@/lib/env";

/** Constant-time HMAC-SHA256 comparison. */
export function hmacMatches(payload: string, signature: string, secret: string) {
  if (!signature || !secret) return false;
  const expected = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** Checkout signature = HMAC_SHA256(order_id + "|" + payment_id, key_secret) */
export function verifyCheckoutSignature(orderId: string, paymentId: string, signature: string, secret = env.razorpay.keySecret) {
  return hmacMatches(`${orderId}|${paymentId}`, signature, secret);
}

/** Webhook signature = HMAC_SHA256(raw_body, webhook_secret) */
export function verifyWebhookSignature(rawBody: string, signature: string, secret = env.razorpay.webhookSecret) {
  return hmacMatches(rawBody, signature, secret);
}

function authHeader() {
  return "Basic " + Buffer.from(`${env.razorpay.keyId}:${env.razorpay.keySecret}`).toString("base64");
}

export async function createOrder(amountPaise: number, receipt: string, notes: Record<string, string>) {
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { Authorization: authHeader(), "Content-Type": "application/json" },
    body: JSON.stringify({ amount: amountPaise, currency: "INR", receipt: receipt.slice(0, 40), notes }),
    cache: "no-store",
  });
  if (!res.ok) {
    console.error("[razorpay] order create failed", res.status, await res.text().catch(() => ""));
    throw new Error("Payment gateway error");
  }
  return (await res.json()) as { id: string; amount: number; currency: string; status: string };
}

export async function fetchPayment(paymentId: string) {
  const res = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: authHeader() },
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Unable to fetch payment from gateway");
  return (await res.json()) as { id: string; order_id: string; amount: number; status: string; method?: string };
}
