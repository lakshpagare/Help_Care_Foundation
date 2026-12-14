import { adminRoute, HttpError, ok, parseBody } from "@/lib/api";
import { createSessionCookie, hashPassword, verifyPassword } from "@/lib/auth";
import { User } from "@/models";
import { changePasswordSchema } from "@/validations/public";
import { audit } from "@/services/audit";

/** Change own password. Bumps sessionVersion → all other sessions are signed out. */
export const POST = adminRoute("dashboard", "read", async (req, { session }) => {
  const { currentPassword, newPassword } = await parseBody(req, changePasswordSchema);
  const user = await User.findById(session.sub).select("+passwordHash");
  if (!user || !(await verifyPassword(currentPassword, user.passwordHash))) throw new HttpError(400, "Current password is incorrect");
  const ver = (user.sessionVersion ?? 1) + 1;
  await User.updateOne({ _id: user._id }, { $set: { passwordHash: await hashPassword(newPassword), sessionVersion: ver } });
  await createSessionCookie({ sub: String(user._id), role: user.role, name: user.name, email: user.email, ver });
  await audit(session, "password-change", "auth", session.sub);
  return ok({ changed: true });
});
