import crypto from "crypto";
import Razorpay from "razorpay";

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY!,
  key_secret: process.env.RAZORPAY_SECRET!,
});

export const isSignedBy = (
  secret: string,
  payload: string,
  signature: unknown
) => {
  const expected = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("hex");
  if (typeof signature !== "string") return false;
  // Compared as bytes: other alphabets need more bytes than letters
  const [given, wanted] = [Buffer.from(signature), Buffer.from(expected)];
  return given.length === wanted.length && crypto.timingSafeEqual(given, wanted);
};

const isRefunded = async (paymentId: string) => {
  const payment = await razorpay.payments.fetch(paymentId);
  return payment.status === "refunded" || Number(payment.amount_refunded) > 0;
};

// Safe to call more than once for the same payment
export const refundOnce = async (paymentId: string) => {
  if (await isRefunded(paymentId)) return;
  try {
    await razorpay.payments.refund(paymentId, {});
  } catch (error) {
    // The webhook and the browser may both have tried at the same moment
    if (!(await isRefunded(paymentId))) throw error;
  }
};

export default razorpay;
