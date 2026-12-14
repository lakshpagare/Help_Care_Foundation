import { deleteHandler, updateHandler } from "@/features/admin/handlers";

export const PUT = updateHandler("gallery");
export const DELETE = deleteHandler("gallery");
