import { getHandler } from "@/features/admin/handlers";

/** Admin: donation detail. `[id]` is the Mongo id. Donors use /receipt with a token. */
export const GET = getHandler("donations");
