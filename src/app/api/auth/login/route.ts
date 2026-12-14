import { HttpError, ok, parseBody, publicRoute } from "@/lib/api";
import { createSessionCookie, verifyPassword } from "@/lib/auth";
import { User } from "@/models";
import { loginSchema } from "@/validations/public";
import { audit } from "@/services/audit";

const GENERIC = "Invalid email or password";
const DUMMY_HASH = "$2b$12$sdctaSdJyoN5ZjGdiaau8eI5Tx9XtUa8P6c0iCQvf39aOI6KeQWee"; // equalise timing

export const POST = publicRoute({ name: "login", limit: 8, windowMs: 15 * 60_000 }, async (req, { ip }) => {
  const { email, password } = await parseBody(req, loginSchema);
  const user = await User.findOne({ email }).select("+passwordHash");
  if (!user) {
    await verifyPassword(password, DUMMY_HASH);
    throw new HttpError(401, GENERIC);
  }
  if (user.lockedUntil && user.lockedUntil > new Date()) throw new HttpError(423, "Account temporarily locked after failed attempts. Try again later.");
  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid || !user.active) {
    const failed = (user.failedLogins || 0) + 1;
    await User.updateOne({ _id: user._id }, { $set: { failedLogins: failed, ...(failed >= 5 ? { lockedUntil: new Date(Date.now() + 15 * 60_000), failedLogins: 0 } : {}) } });
    await audit({ sub: String(user._id), email: user.email }, "login-failed", "auth", String(user._id), undefined, ip);
    throw new HttpError(401, GENERIC);
  }
  await User.updateOne({ _id: user._id }, { $set: { failedLogins: 0, lastLoginAt: new Date() }, $unset: { lockedUntil: 1 } });
  await createSessionCookie({ sub: String(user._id), role: user.role, name: user.name, email: user.email, ver: user.sessionVersion ?? 1 });
  await audit({ sub: String(user._id), email: user.email }, "login", "auth", String(user._id), undefined, ip);
  return ok({ name: user.name, role: user.role });
});
