// Fixed values shared by the runner, the tests and the stand-in services. None of
// them are real secrets.
export const SITE_PORT = 3111;
export const RAZORPAY_PORT = 3112;
export const SITE = `http://localhost:${SITE_PORT}`;
export const RAZORPAY = `http://127.0.0.1:${RAZORPAY_PORT}`;

export const DIST_DIR = ".next-test";

// Every variable the app reads is set here, so nothing from .env.local is used
export const appEnv = (databaseUrl: string) => ({
  DATABASE_URL: databaseUrl,
  NEXTAUTH_URL: SITE,
  NEXTAUTH_SECRET: "test-login-secret",
  GOOGLE_CLIENT_ID: "test",
  GOOGLE_CLIENT_SECRET: "test",
  GITHUB_ID: "test",
  GITHUB_SECRET: "test",
  NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME: "demo",
  RAZORPAY_KEY: "rzp_test_key",
  RAZORPAY_SECRET: "test-razorpay-secret",
  RAZORPAY_WEBHOOK_SECRET: "test-webhook-secret",
  // Vercel's servers use UTC while guests don't, so the tests do the same
  TZ: "UTC",
  NEXT_DIST_DIR: DIST_DIR,
  NEXT_TELEMETRY_DISABLED: "1",
});

export const LOGIN_SECRET = appEnv("").NEXTAUTH_SECRET;
export const PAYMENT_SECRET = appEnv("").RAZORPAY_SECRET;
export const WEBHOOK_SECRET = appEnv("").RAZORPAY_WEBHOOK_SECRET;
