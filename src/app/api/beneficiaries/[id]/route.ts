import { deleteHandler, getHandler, updateHandler } from "@/features/admin/handlers";

export const GET = getHandler("beneficiaries");
export const PUT = updateHandler("beneficiaries");
export const DELETE = deleteHandler("beneficiaries");
