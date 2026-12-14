import "server-only";
import nodemailer from "nodemailer";
import { env, features } from "@/lib/env";

let transporter: ReturnType<typeof nodemailer.createTransport> | null = null;

function getTransport() {
  if (!features.email()) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.email.host,
      port: env.email.port,
      secure: env.email.port === 465,
      auth: env.email.user ? { user: env.email.user, pass: env.email.password } : undefined,
    });
  }
  return transporter;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function layout(title: string, bodyHtml: string) {
  return `<!doctype html><html><body style="margin:0;background:#F8F5EA;font-family:Inter,Arial,sans-serif;color:#202820">
  <table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 12px">
  <table width="560" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:16px;overflow:hidden">
  <tr><td style="background:#174B35;color:#fff;padding:24px 28px;font-size:20px;font-weight:700">Help Care Foundation
  <div style="font-size:13px;font-weight:400;color:#D6AE53">Together for Humanity.</div></td></tr>
  <tr><td style="padding:28px"><h2 style="margin:0 0 12px;color:#174B35">${esc(title)}</h2>${bodyHtml}</td></tr>
  </table></td></tr></table></body></html>`;
}

/** Sends an email if SMTP is configured; otherwise logs (never throws to callers). */
export async function sendEmail(opts: { to: string; subject: string; title: string; paragraphs: string[]; attachments?: { filename: string; content: Buffer }[] }) {
  const html = layout(opts.title, opts.paragraphs.map((p) => `<p style="line-height:1.6;margin:0 0 12px">${esc(p)}</p>`).join(""));
  const t = getTransport();
  if (!t) {
    console.info(`[email:disabled] to=${opts.to} subject="${opts.subject}"`);
    return { sent: false };
  }
  try {
    await t.sendMail({ from: env.email.from, to: opts.to, subject: opts.subject, html, attachments: opts.attachments });
    return { sent: true };
  } catch (e) {
    console.error("[email] send failed:", (e as Error).message);
    return { sent: false };
  }
}

export async function notifyAdminByEmail(subject: string, lines: string[]) {
  if (!env.adminEmail) return;
  await sendEmail({ to: env.adminEmail, subject, title: subject, paragraphs: lines });
}
