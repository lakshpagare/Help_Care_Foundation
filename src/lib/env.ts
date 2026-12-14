import "server-only";

/** Server-only environment access. Nothing here is ever sent to the browser. */
export const env = {
  mongoUri: process.env.MONGODB_URI || "",
  authSecret: process.env.AUTH_SECRET || "",
  appUrl: (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, ""),
  isProd: process.env.NODE_ENV === "production",
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || "",
    apiKey: process.env.CLOUDINARY_API_KEY || "",
    apiSecret: process.env.CLOUDINARY_API_SECRET || "",
  },
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID || "",
    keySecret: process.env.RAZORPAY_KEY_SECRET || "",
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || "",
  },
  email: {
    host: process.env.EMAIL_SERVER_HOST || "",
    port: Number(process.env.EMAIL_SERVER_PORT || 587),
    user: process.env.EMAIL_SERVER_USER || "",
    password: process.env.EMAIL_SERVER_PASSWORD || "",
    from: process.env.EMAIL_FROM || "Help Care Foundation <no-reply@example.org>",
  },
  adminEmail: process.env.ADMIN_EMAIL || "",
};

export const features = {
  db: () => !!env.mongoUri,
  razorpay: () => !!(env.razorpay.keyId && env.razorpay.keySecret),
  cloudinary: () => !!(env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret),
  email: () => !!env.email.host,
  /** Labelled payment simulation: always in dev, in prod only if explicitly enabled. */
  testPayments: () => !features.razorpay() && (!env.isProd || process.env.PAYMENT_TEST_MODE === "true"),
};
