import { createHmac } from "crypto";

import { PAYMENT_SECRET, RAZORPAY_PORT } from "./config";

// A stand-in for Razorpay with just the calls the app makes. Paths that start
// with /_ are for the tests: they look inside or make the next call fail.
interface Order {
  id: string;
  amount: number;
  notes: Record<string, string>;
}

const DELAY = 50; // The real one isn't instant, and races need some time to happen

export const startRazorpay = () => {
  const orders = new Map<string, Order>();
  const refunds = new Map<string, number>();
  const failing = new Set<string>(); // Listings whose next order fails, payments whose next refund fails
  let count = 0;

  const json = (data: unknown, status = 200) =>
    Response.json(data, {
      status,
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  const problem = (description: string, status = 400) =>
    json({ error: { code: "BAD_REQUEST_ERROR", description } }, status);

  return Bun.serve({
    port: RAZORPAY_PORT,
    hostname: "127.0.0.1",
    async fetch(request) {
      const path = new URL(request.url).pathname.replace(/^\/v1/, "");
      const [, kind, id, action] = path.split("/");

      if (kind === "_fail") {
        failing.add(id);
        return json({});
      }
      if (kind === "_orders") {
        return json([...orders.values()].filter((o) => o.notes.listingId === id));
      }
      if (kind === "_refunds") return json(refunds.get(id) ?? 0);
      // What the payment window does when a guest pays
      if (kind === "_pay") {
        const paymentId = `pay_${id}_${++count}`;
        const signature = createHmac("sha256", PAYMENT_SECRET)
          .update(`${id}|${paymentId}`)
          .digest("hex");
        return json({
          razorpay_order_id: id,
          razorpay_payment_id: paymentId,
          razorpay_signature: signature,
        });
      }

      await Bun.sleep(DELAY);
      if (kind === "orders" && request.method === "POST") {
        const { amount, notes } = await request.json();
        if (failing.delete(notes.listingId)) return problem("Try later", 500);
        const values = Object.values<string>(notes);
        // Limits from Razorpay's documentation
        if (values.length > 15 || values.some((value) => value.length > 256)) {
          return problem("Too many or too long notes");
        }
        const order = { id: `order_${++count}`, amount, notes };
        orders.set(order.id, order);
        return json(order);
      }
      if (kind === "orders") {
        const order = orders.get(id);
        return order ? json(order) : problem("The id provided does not exist");
      }
      if (kind === "payments" && action === "refund") {
        if (failing.delete(id)) return problem("Try later", 500);
        if (refunds.has(id)) {
          return problem("The payment has been fully refunded already");
        }
        refunds.set(id, 1);
        return json({ id: `rfnd_${id}` });
      }
      if (kind === "payments") {
        const isRefunded = refunds.has(id);
        return json({
          id,
          status: isRefunded ? "refunded" : "captured",
          amount: 100000,
          amount_refunded: isRefunded ? 100000 : 0,
          currency: "INR",
          method: "upi",
          email: "guest@example.com",
          contact: "+919999999999",
          created_at: 1760000000,
        });
      }
      return problem(`Not in the stand-in: ${path}`, 404);
    },
  });
};
