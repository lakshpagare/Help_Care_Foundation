import "server-only";
import { PDFDocument, StandardFonts, rgb, degrees, type PDFFont, type PDFPage } from "pdf-lib";
import { formatINR } from "@/lib/money";

const GREEN = rgb(0x17 / 255, 0x4b / 255, 0x35 / 255);
const GOLD = rgb(0xd6 / 255, 0xae / 255, 0x53 / 255);
const TEXT = rgb(0x20 / 255, 0x28 / 255, 0x20 / 255);
const MUTED = rgb(0x72 / 255, 0x7b / 255, 0x73 / 255);

/** Standard PDF fonts are WinAnsi only — strip characters they cannot encode (e.g. Devanagari). */
const safe = (s: string | undefined | null) =>
  (s ?? "").replace(/₹/g, "Rs. ").replace(/[^\x20-\x7E -ÿ]/g, "").trim();

const inr = (paise: number) => safe(formatINR(paise, { decimals: true }));

function header(page: PDFPage, bold: PDFFont, reg: PDFFont, title: string) {
  const { width, height } = page.getSize();
  page.drawRectangle({ x: 0, y: height - 110, width, height: 110, color: GREEN });
  page.drawText("Help Care Foundation", { x: 48, y: height - 58, size: 22, font: bold, color: rgb(1, 1, 1) });
  page.drawText("Together for Humanity.", { x: 48, y: height - 80, size: 11, font: reg, color: GOLD });
  page.drawText(title, { x: width - 48 - bold.widthOfTextAtSize(title, 13), y: height - 62, size: 13, font: bold, color: rgb(1, 1, 1) });
}

export type ReceiptInput = {
  receiptNumber: string;
  donationId: string;
  donorName: string;
  email: string;
  phone?: string;
  pan?: string;
  amount: number;
  purpose: string;
  method: string;
  transactionId?: string;
  paidAt: Date;
  isTest?: boolean;
  org: {
    address?: string;
    email?: string;
    phone?: string;
    registrationNumber?: string;
    panNumber?: string;
    has80G?: boolean;
    reg80GNumber?: string;
    reg80GValidity?: string;
  };
};

export async function donationReceiptPdf(d: ReceiptInput) {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Donation Receipt ${d.receiptNumber}`);
  pdf.setAuthor("Help Care Foundation");
  const page = pdf.addPage([595, 842]);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const reg = await pdf.embedFont(StandardFonts.Helvetica);
  header(page, bold, reg, "DONATION RECEIPT");
  const { width } = page.getSize();

  if (d.isTest) {
    page.drawText("TEST MODE - NOT A VALID RECEIPT - NO MONEY RECEIVED", { x: 70, y: 420, size: 18, font: bold, color: rgb(0.85, 0.2, 0.2), rotate: degrees(30), opacity: 0.35 });
  }

  let y = 690;
  const row = (label: string, value: string) => {
    page.drawText(label, { x: 48, y, size: 10, font: reg, color: MUTED });
    page.drawText(safe(value) || "-", { x: 210, y, size: 11, font: bold, color: TEXT });
    y -= 24;
  };
  page.drawText("Thank you for your generous contribution.", { x: 48, y: y + 20, size: 12, font: reg, color: TEXT });
  y -= 16;
  row("Receipt No.", d.receiptNumber);
  row("Donation ID", d.donationId);
  row("Date", d.paidAt.toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" }));
  row("Received from", d.donorName);
  row("Email", d.email);
  if (d.phone) row("Phone", d.phone);
  if (d.pan && d.org.has80G) row("Donor PAN", d.pan);
  row("Purpose", d.purpose.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()));
  row("Payment method", d.method);
  if (d.transactionId) row("Transaction ID", d.transactionId);

  y -= 8;
  page.drawRectangle({ x: 48, y: y - 18, width: width - 96, height: 50, color: rgb(0.973, 0.961, 0.918), borderColor: GOLD, borderWidth: 1 });
  page.drawText("Amount received", { x: 64, y: y + 2, size: 11, font: reg, color: MUTED });
  const amt = inr(d.amount);
  page.drawText(amt, { x: width - 64 - bold.widthOfTextAtSize(amt, 20), y: y - 2, size: 20, font: bold, color: GREEN });
  y -= 60;

  const lines: string[] = [];
  if (d.org.registrationNumber) lines.push(`Registration No.: ${d.org.registrationNumber}`);
  if (d.org.panNumber) lines.push(`Organisation PAN: ${d.org.panNumber}`);
  if (d.org.has80G && d.org.reg80GNumber) {
    lines.push(`80G Registration: ${d.org.reg80GNumber}${d.org.reg80GValidity ? ` (valid: ${d.org.reg80GValidity})` : ""}`);
  } else {
    lines.push("This receipt is an acknowledgement of donation. It does not certify any tax exemption.");
  }
  if (d.org.address) lines.push(d.org.address);
  if (d.org.email || d.org.phone) lines.push([d.org.email, d.org.phone].filter(Boolean).join("  |  "));
  for (const l of lines) {
    page.drawText(safe(l).slice(0, 110), { x: 48, y, size: 9.5, font: reg, color: MUTED });
    y -= 16;
  }
  page.drawText("This is a computer-generated receipt and does not require a signature.", { x: 48, y: 60, size: 9, font: reg, color: MUTED });
  return Buffer.from(await pdf.save());
}

/** Generic tabular report PDF (landscape, auto-paginated). */
export async function tablePdf(title: string, subtitle: string, columns: string[], rows: (string | number)[][], summary: [string, string][] = []) {
  const pdf = await PDFDocument.create();
  pdf.setTitle(title);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const reg = await pdf.embedFont(StandardFonts.Helvetica);
  const W = 842, H = 595, M = 36;
  const colW = (W - M * 2) / Math.max(columns.length, 1);
  let page = pdf.addPage([W, H]);
  header(page, bold, reg, safe(title).toUpperCase().slice(0, 48));
  let y = H - 140;
  page.drawText(safe(subtitle), { x: M, y: y + 6, size: 10, font: reg, color: MUTED });
  y -= 14;
  for (const [k, v] of summary) {
    page.drawText(`${safe(k)}: `, { x: M, y, size: 10, font: reg, color: MUTED });
    page.drawText(safe(v), { x: M + 160, y, size: 10, font: bold, color: TEXT });
    y -= 15;
  }
  y -= 8;
  const drawHead = () => {
    page.drawRectangle({ x: M, y: y - 6, width: W - M * 2, height: 20, color: GREEN });
    columns.forEach((c, i) => page.drawText(safe(c).slice(0, 26), { x: M + 4 + i * colW, y, size: 8.5, font: bold, color: rgb(1, 1, 1) }));
    y -= 22;
  };
  drawHead();
  rows.forEach((r, ri) => {
    if (y < 50) {
      page = pdf.addPage([W, H]);
      y = H - 50;
      drawHead();
    }
    if (ri % 2 === 0) page.drawRectangle({ x: M, y: y - 5, width: W - M * 2, height: 17, color: rgb(0.973, 0.961, 0.918) });
    r.forEach((cell, i) => {
      const maxChars = Math.max(6, Math.floor(colW / 4.6));
      page.drawText(safe(String(cell ?? "")).slice(0, maxChars), { x: M + 4 + i * colW, y, size: 8, font: reg, color: TEXT });
    });
    y -= 17;
  });
  if (!rows.length) page.drawText("No records for the selected period.", { x: M, y, size: 10, font: reg, color: MUTED });
  const pages = pdf.getPages();
  pages.forEach((p, i) => p.drawText(`Page ${i + 1} of ${pages.length}  -  Generated ${new Date().toLocaleString("en-IN")}`, { x: M, y: 20, size: 8, font: reg, color: MUTED }));
  return Buffer.from(await pdf.save());
}
