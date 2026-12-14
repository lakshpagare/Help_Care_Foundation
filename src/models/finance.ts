import { Schema } from "mongoose";
import { model, baseOpts } from "./_shared";
import { DONATION_PURPOSES } from "../config/site";

/* ─────────── Donation ─────────── */
const DonationSchema = new Schema(
  {
    donationId: { type: String, required: true, unique: true }, // HCF-DON-2026-00001
    receiptNumber: { type: String, unique: true, sparse: true },
    donorName: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    phone: { type: String, trim: true },
    pan: { type: String, trim: true, uppercase: true }, // optional, only if org has 80G
    address: String,
    message: { type: String, maxlength: 1000 },
    anonymous: { type: Boolean, default: false },
    amount: { type: Number, required: true, min: 100 }, // paise
    currency: { type: String, default: "INR" },
    purpose: { type: String, enum: DONATION_PURPOSES, default: "general", index: true },
    project: { type: Schema.Types.ObjectId, ref: "Project", index: true },
    campaign: { type: Schema.Types.ObjectId, ref: "Campaign" },
    frequency: { type: String, enum: ["one-time", "monthly"], default: "one-time" },
    method: { type: String, enum: ["razorpay", "bank-transfer", "cash", "cheque", "upi-offline", "test"], required: true, index: true },
    status: { type: String, enum: ["created", "pending", "paid", "failed", "refunded"], default: "created", index: true },
    razorpayOrderId: { type: String, unique: true, sparse: true },
    razorpayPaymentId: { type: String, unique: true, sparse: true },
    transactionRef: String, // bank/UTR/cheque reference for offline donations
    paidAt: Date,
    receiptToken: { type: String, select: false }, // grants donor access to their PDF receipt
    consent: { type: Boolean, default: false },
    isTest: { type: Boolean, default: false, index: true }, // test-mode simulation — never counted
    isDemo: { type: Boolean, default: false, index: true }, // seed data — never counted
    notes: String,
    recordedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  baseOpts,
);
DonationSchema.index({ status: 1, isDemo: 1, isTest: 1, paidAt: -1 });
DonationSchema.index({ donorName: "text", email: "text", donationId: "text" });
export const Donation = model("Donation", DonationSchema);

/** Filter that selects only real, verified money. Use for every public/financial total. */
export const REAL_PAID = { status: "paid", isDemo: { $ne: true }, isTest: { $ne: true } } as const;

/* ─────────── Payment (gateway transaction log) ─────────── */
const PaymentSchema = new Schema(
  {
    donation: { type: Schema.Types.ObjectId, ref: "Donation", required: true, index: true },
    provider: { type: String, enum: ["razorpay", "test", "manual"], required: true },
    orderId: String,
    paymentId: { type: String, unique: true, sparse: true },
    amount: { type: Number, required: true }, // paise
    status: { type: String, enum: ["captured", "failed", "authorized", "refunded"], required: true },
    method: String, // card / upi / netbanking (from gateway) — no card numbers stored
    source: { type: String, enum: ["checkout-verify", "webhook", "admin", "test"], required: true },
    errorCode: String,
    errorDescription: String,
    isTest: { type: Boolean, default: false },
  },
  baseOpts,
);
export const Payment = model("Payment", PaymentSchema);

/* ─────────── Expense ─────────── */
const ExpenseSchema = new Schema(
  {
    expenseId: { type: String, required: true, unique: true },
    title: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ["program", "medical", "education", "food", "animal-welfare", "administration", "travel", "events", "other"],
      default: "program",
      index: true,
    },
    project: { type: Schema.Types.ObjectId, ref: "Project", index: true },
    amount: { type: Number, required: true, min: 1 }, // paise
    date: { type: Date, required: true, index: true },
    description: String,
    paymentMethod: { type: String, enum: ["bank-transfer", "cash", "cheque", "upi", "card", "other"], default: "bank-transfer" },
    vendor: String,
    invoiceUrl: String,
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending", index: true },
    approvedBy: { type: Schema.Types.ObjectId, ref: "User" },
    isDemo: { type: Boolean, default: false, index: true },
  },
  baseOpts,
);
ExpenseSchema.index({ title: "text", vendor: "text", expenseId: "text" });
export const Expense = model("Expense", ExpenseSchema);
