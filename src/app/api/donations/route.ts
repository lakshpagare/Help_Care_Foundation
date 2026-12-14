import { listHandler } from "@/features/admin/handlers";
import { publicRoute } from "@/lib/api";
import { startDonation } from "@/services/checkout";

/** Admin: list donations (search, filters, pagination). */
export const GET = listHandler("donations");

/** Public: start a donation (same as /api/payments/create-order). */
export const POST = publicRoute({ name: "create-order", limit: 8 }, async (req, { ip }) => startDonation(req, ip));
