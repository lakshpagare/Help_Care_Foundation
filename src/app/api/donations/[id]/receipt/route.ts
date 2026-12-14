import crypto from "node:crypto";
import { connectDB } from "@/lib/db";
import { fail, handleError } from "@/lib/api";
import { getSession } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { Donation } from "@/models";
import { buildReceipt } from "@/services/donations";
import { fileResponse } from "@/services/csv";

/**
 * PDF receipt. `[id]` = public donation ID (HCF-DON-…).
 * Access: the donor via the secret token emailed / shown after payment, or an admin with donations:read.
 */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    if (!rateLimit(`receipt:${clientIp(req)}`, 30, 60_000).ok) return fail(429, "Too many requests");
    const { id } = await ctx.params;
    await connectDB();
    const d = await Donation.findOne({ donationId: id }).select("+receiptToken");
    if (!d || d.status !== "paid") return fail(404, "Receipt not available");
    const token = new URL(req.url).searchParams.get("token") || "";
    const tokenOk =
      !!d.receiptToken && token.length === d.receiptToken.length && crypto.timingSafeEqual(Buffer.from(token), Buffer.from(d.receiptToken));
    if (!tokenOk) {
      const s = await getSession();
      if (!s || !can(s.role, "donations", "read")) return fail(403, "Not authorised");
    }
    const pdf = await buildReceipt(d);
    return fileResponse(pdf, `${d.receiptNumber}.pdf`, "application/pdf");
  } catch (e) {
    return handleError(e);
  }
}
