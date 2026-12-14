import { z } from "zod";
import { DONATION_PURPOSES } from "@/config/site";

/**
 * Error messages are i18n keys (validation.*) — the form components translate them,
 * so the same schema produces English or Marathi messages.
 */
const req = "validation.required";
export const phoneRegex = /^(\+91[\s-]?)?[6-9]\d{9}$/;

const name = z.string().trim().min(2, "validation.name").max(120, "validation.tooLong");
const email = z.string().trim().toLowerCase().email("validation.email").max(160);
const phone = z.string().trim().regex(phoneRegex, "validation.phone");
const optionalPhone = z.union([phone, z.literal("")]).optional();
const consent = z.literal(true, { message: "validation.consent" });

export const donationSchema = z
  .object({
    amount: z.coerce.number({ message: "validation.amount" }).int("validation.amount").min(10, "validation.amountMin").max(1_000_000, "validation.amountMax"),
    purpose: z.enum(DONATION_PURPOSES),
    frequency: z.enum(["one-time", "monthly"]).default("one-time"),
    method: z.enum(["online", "bank-transfer"]).default("online"),
    donorName: name,
    email,
    phone: optionalPhone,
    pan: z.union([z.string().trim().toUpperCase().regex(/^[A-Z]{5}[0-9]{4}[A-Z]$/, "validation.pan"), z.literal("")]).optional(),
    message: z.string().trim().max(1000, "validation.tooLong").optional(),
    anonymous: z.boolean().default(false),
    project: z.string().regex(/^[a-f0-9]{24}$/).optional().or(z.literal("")),
    transactionRef: z.string().trim().max(80).optional(),
    consent,
  })
  .refine((d) => d.method !== "bank-transfer" || (d.transactionRef && d.transactionRef.length >= 4), {
    message: "validation.transactionRef",
    path: ["transactionRef"],
  });
export type DonationInput = z.input<typeof donationSchema>;

export const verifyPaymentSchema = z.object({
  donationId: z.string().min(5).max(40),
  razorpay_order_id: z.string().min(5).max(60).optional(),
  razorpay_payment_id: z.string().min(5).max(60).optional(),
  razorpay_signature: z.string().min(10).max(200).optional(),
  test: z.boolean().optional(),
  testOutcome: z.enum(["success", "failure"]).optional(),
});

export const volunteerSchema = z.object({
  name,
  email,
  phone,
  city: z.string().trim().min(2, req).max(80),
  ageGroup: z.enum(["18-25", "26-40", "41-60", "60+", ""]).optional(),
  skills: z.array(z.string().max(40)).max(15).default([]),
  interests: z.array(z.string().max(40)).min(1, "validation.interests").max(10),
  availability: z.string().min(1, req).max(60),
  message: z.string().trim().max(1500, "validation.tooLong").optional(),
  consent,
});
export type VolunteerInput = z.input<typeof volunteerSchema>;

export const helpRequestSchema = z.object({
  name,
  phone,
  email: z.union([email, z.literal("")]).optional(),
  category: z.string().min(2, req).max(40),
  description: z.string().trim().min(20, "validation.descriptionMin").max(3000, "validation.tooLong"),
  city: z.string().trim().min(2, req).max(80),
  requiredSupport: z.string().trim().min(3, req).max(300),
  documents: z.array(z.string().max(500)).max(5).default([]),
  consent,
});
export type HelpRequestInput = z.input<typeof helpRequestSchema>;

export const contactSchema = z.object({
  name,
  email,
  phone: optionalPhone,
  subject: z.string().trim().min(3, req).max(150),
  message: z.string().trim().min(10, "validation.messageMin").max(3000, "validation.tooLong"),
  website: z.string().max(0).optional(), // honeypot
});
export type ContactInput = z.input<typeof contactSchema>;

export const eventRegistrationSchema = z.object({
  name,
  email,
  phone: optionalPhone,
  attendees: z.coerce.number().int().min(1).max(20).default(1),
  message: z.string().trim().max(500).optional(),
  consent,
});
export type EventRegistrationInput = z.input<typeof eventRegistrationSchema>;

export const newsletterSchema = z.object({ email, locale: z.enum(["en", "mr"]).default("en") });

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters").max(200),
});

export const strongPassword = z
  .string()
  .min(12, "Use at least 12 characters")
  .max(200)
  .regex(/[a-z]/, "Add a lowercase letter")
  .regex(/[A-Z]/, "Add an uppercase letter")
  .regex(/[0-9]/, "Add a number");

export const changePasswordSchema = z.object({ currentPassword: z.string().min(1), newPassword: strongPassword });
