import { createHmac, randomUUID } from "crypto";

import { day, Person } from "./data";
import { Reply, visitor } from "./client";
import { RAZORPAY, WEBHOOK_SECRET } from "./config";

const ask = (path: string) => fetch(RAZORPAY + path).then((r) => r.json());

export const razorpay = {
  // What the payment window gives back after paying an order
  pay: (orderId: string) => ask(`/_pay/${orderId}`),
  ordersOf: (listingId: string) => ask(`/_orders/${listingId}`),
  refundsOf: (paymentId: string): Promise<number> => ask(`/_refunds/${paymentId}`),
  failNext: (listingOrPaymentId: string) => ask(`/_fail/${listingOrPaymentId}`),
};

export const startPayment = (
  guest: Pick<Person, "site">,
  listingId: string,
  from: number,
  to: number,
  { key = randomUUID() as string, ...extra }: { key?: string; [name: string]: unknown } = {}
) =>
  guest.site.post(
    "/api/order",
    { listingId, startDate: day(from), endDate: day(to), ...extra },
    { headers: { "Idempotency-Key": key } }
  );

export const confirm = (guest: Pick<Person, "site">, payment: object) =>
  guest.site.post("/api/reservations", payment);

export const sendWebhook = (
  orderId: string,
  paymentId: string,
  { secret = WEBHOOK_SECRET, event = "order.paid" } = {}
): Promise<Reply> => {
  const raw = JSON.stringify({
    event,
    payload: {
      order: { entity: { id: orderId } },
      payment: { entity: { id: paymentId } },
    },
  });
  return visitor.post("/api/webhooks/razorpay", undefined, {
    raw,
    headers: {
      "x-razorpay-signature": createHmac("sha256", secret).update(raw).digest("hex"),
    },
  });
};

// The whole way from choosing dates to a booking
export const book = async (
  guest: Pick<Person, "site">,
  listingId: string,
  from: number,
  to: number
) => {
  const order = await startPayment(guest, listingId, from, to);
  if (order.status !== 200) throw new Error(`No order: ${order.text}`);
  const payment = await razorpay.pay(order.body.id);
  const reply = await confirm(guest, payment);
  return { order: order.body, payment, reply };
};
