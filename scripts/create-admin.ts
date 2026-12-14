/**
 * Secure Super Admin bootstrap (CLI only — never exposed over HTTP).
 *
 *   BOOTSTRAP_ADMIN_NAME="Your Name" BOOTSTRAP_ADMIN_EMAIL=you@org.in BOOTSTRAP_ADMIN_PASSWORD='...' npm run create-admin
 *
 * Refuses to run if an active Super Admin already exists (use --reset-password to reset
 * that specific account's password instead). Remove the BOOTSTRAP_* values afterwards.
 */
import bcrypt from "bcryptjs";
import { connect, disconnect } from "./_env";
import { User } from "../src/models/User";
import { Role } from "../src/models/Role";
import { ROLES, ROLE_LABELS, ROLE_PERMISSIONS } from "../src/lib/permissions";

const strong = (p: string) => p.length >= 12 && /[a-z]/.test(p) && /[A-Z]/.test(p) && /[0-9]/.test(p);

async function main() {
  await connect();
  const name = process.env.BOOTSTRAP_ADMIN_NAME?.trim();
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD ?? "";
  const reset = process.argv.includes("--reset-password");

  if (!name || !email || !password) throw new Error("Set BOOTSTRAP_ADMIN_NAME, BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD (in .env.local or the shell).");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("BOOTSTRAP_ADMIN_EMAIL is not a valid email.");
  if (!strong(password)) throw new Error("Password must be 12+ characters with upper-case, lower-case and a number.");
  if (["Admin@12345", "Password123!", "ChangeMe1234"].includes(password)) throw new Error("Choose a unique password.");

  // ensure role documents exist (descriptive; permissions are enforced in code)
  for (const key of ROLES) {
    await Role.updateOne({ key }, { $set: { key, name: ROLE_LABELS[key], permissions: Object.entries(ROLE_PERMISSIONS[key]).map(([module, actions]) => ({ module, actions })) } }, { upsert: true });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  if (reset) {
    const u = await User.findOne({ email, role: "super_admin" });
    if (!u) throw new Error("No Super Admin with that email.");
    await User.updateOne({ _id: u._id }, { $set: { passwordHash, active: true, failedLogins: 0 }, $inc: { sessionVersion: 1 }, $unset: { lockedUntil: 1 } });
    console.log(`✔ Password reset for ${email}. All existing sessions were signed out.`);
    return;
  }

  const existing = await User.countDocuments({ role: "super_admin", active: true });
  if (existing > 0) throw new Error("An active Super Admin already exists. Sign in and create further users from Admin › Users. (Use --reset-password to reset a Super Admin password.)");
  if (await User.exists({ email })) throw new Error("A user with that email already exists.");

  await User.create({ name, email, passwordHash, role: "super_admin", active: true, sessionVersion: 1 });
  console.log(`✔ Super Admin created: ${email}`);
  console.log("  → Remove BOOTSTRAP_ADMIN_PASSWORD from your environment now.");
}

main()
  .catch((e) => { console.error("✖", e.message); process.exitCode = 1; })
  .finally(disconnect);
