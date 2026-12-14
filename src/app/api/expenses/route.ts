import { createHandler, listHandler } from "@/features/admin/handlers";

export const GET = listHandler("expenses");
export const POST = createHandler("expenses");
