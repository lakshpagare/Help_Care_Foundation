import { createHandler, listHandler } from "@/features/admin/handlers";

/** Admin only — beneficiary data is never exposed publicly. */
export const GET = listHandler("beneficiaries");
export const POST = createHandler("beneficiaries");
