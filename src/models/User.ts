import { Schema, type InferSchemaType } from "mongoose";
import { model, baseOpts } from "./_shared";
import { ROLES } from "../lib/permissions";

const UserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, required: true, default: "content_manager", index: true },
    active: { type: Boolean, default: true },
    phone: { type: String, trim: true },
    lastLoginAt: Date,
    failedLogins: { type: Number, default: 0 },
    lockedUntil: Date,
    /** bump to invalidate all existing sessions (password change / deactivate) */
    sessionVersion: { type: Number, default: 1 },
  },
  baseOpts,
);
UserSchema.index({ name: "text", email: "text" });

export type UserDoc = InferSchemaType<typeof UserSchema> & { _id: string };
export const User = model("User", UserSchema);
