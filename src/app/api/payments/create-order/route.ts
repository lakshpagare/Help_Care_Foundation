import { publicRoute } from "@/lib/api";
import { startDonation } from "@/services/checkout";

/**
 * Creates a Donation record (status=created) and, when Razorpay is configured, a server-side
 * Razorpay order for the exact amount. The client never chooses the amount charged.
 */
export const POST = publicRoute({ name: "create-order", limit: 8, windowMs: 60_000 }, async (req, { ip }) => startDonation(req, ip));
