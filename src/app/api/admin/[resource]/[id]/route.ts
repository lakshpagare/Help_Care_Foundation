import { deleteHandler, getHandler, patchHandler, updateHandler } from "@/features/admin/handlers";

export const GET = getHandler();
export const PUT = updateHandler();
export const PATCH = patchHandler();
export const DELETE = deleteHandler();
