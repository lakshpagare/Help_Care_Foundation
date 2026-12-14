import { Schema } from "mongoose";
import { model, baseOpts } from "./_shared";
import { ROLES } from "../lib/permissions";

/**
 * Descriptive role records (seeded from ROLE_PERMISSIONS). Authorization is enforced from
 * the code-defined permission matrix so a DB edit can never silently escalate privileges.
 */
const RoleSchema = new Schema(
  {
    key: { type: String, enum: ROLES, required: true, unique: true },
    name: { type: String, required: true },
    description: String,
    permissions: [{ module: String, actions: [String] }],
  },
  baseOpts,
);
export const Role = model("Role", RoleSchema);
