import { describe, expect, test } from "bun:test";
import { randomUUID } from "crypto";

import { db } from "../support/db";
import { visitor } from "../support/client";
import { book, confirm, razorpay, sendWebhook, startPayment } from "../support/booking";
import {
  createPerson,
  createPlace,
  createStay,
  day,
  midnight,
  monday,
  NO_ID,
} from "../support/data";

const setUp = async (data: Parameters<typeof createPlace>[1] = {}) => {
  const [host, guest, other] = await Promise.all([
    createPerson(),
    createPerson(),
    createPerson(),
  ]);
  return { host, guest, other, place: await createPlace(host, data) };
};

const staysAt = (listingId: string) => db.reservation.findMany({ where: { listingId } });
const times = <T>(count: number, make: (index: number) => T) =>
  Array.from({ length: count }, (_, index) => make(index));
const statuses = (replies: { status: number }[]) => replies.map((r) => r.status).sort();

describe("starting a payment", () => {
  test("the server decides the price", async () => {
    const { guest, place } = await setUp({
      weekendPrice: 1500,
      cleaningFee: 500,
      discounts: [{ nights: 7, percent: 10 }],
      fees: [{ name: "Breakfast", amount: 100, perNight: true }],
    });
    const from = monday(30);
    const { status, body } = await startPayment(guest, place.id, from, from + 7, {
      totalPrice: 1,
      amount: 1,
    });
    expect(status).toBe(200);
    // 5 × 1000 + 2 × 1500, minus 10%, plus 500 and 7 × 100. Razorpay counts in paise
    expect(body.amount).toBe((8000 - 800 + 500 + 700) * 100);
    expect(body.key).toBe("rzp_test_key");
  });

  test("refuses stays that make no sense", async () => {
    const { guest, place } = await setUp();
    const status = async (...stay: [string, number, number]) =>
      (await startPayment(guest, ...stay)).status;
    expect(await status(place.id, 10, 10)).toBe(400);
    expect(await status(place.id, 12, 10)).toBe(400);
    expect(await status(place.id, -9, -5)).toBe(400);
    expect(await status(place.id, 10, 376)).toBe(400);
    expect(await status("nonsense", 10, 12)).toBe(400);
    expect(await status(NO_ID, 10, 12)).toBe(404);
    expect((await startPayment({ site: visitor }, place.id, 10, 12)).status).toBe(401);
  });

  test("refuses days that are taken, but not the checkout day", async () => {
    const { host, guest, other, place } = await setUp();
    await createStay(other, place, 10, 13);
    await host.site.post(`/api/listing/${place.id}/blocks`, {
      startDate: day(20),
      endDate: day(22),
    });
    const status = async (from: number, to: number) =>
      (await startPayment(guest, place.id, from, to)).status;
    for (const [from, to] of [[9, 11], [12, 14], [11, 12], [9, 14], [10, 13], [21, 23]]) {
      expect(await status(from, to)).toBe(409);
    }
    expect(await status(13, 14)).toBe(200);
    expect(await status(8, 10)).toBe(200);
    expect(await status(22, 23)).toBe(200);
  });

  test("a problem at Razorpay is explained and can be tried again", async () => {
    const { guest, place } = await setUp();
    const key = randomUUID();
    await razorpay.failNext(place.id);
    expect((await startPayment(guest, place.id, 10, 12, { key })).status).toBe(500);
    expect((await startPayment(guest, place.id, 10, 12, { key })).status).toBe(200);
  });
});

describe("guests from different time zones", () => {
  // New Zealand in summer, India, Britain, New York and Hawaii
  const ZONES = [13, 5.5, 0, -5, -10];

  test("can arrive on the day another one leaves, but not share a night", async () => {
    const { host, guest, other } = await setUp();
    const wrong: unknown[] = [];
    await Promise.all(
      ZONES.map(async (theirs) => {
        const place = await createPlace(host);
        await createStay(other, place, 10, 12, {
          startDate: midnight(10, theirs),
          endDate: midnight(12, theirs),
        });
        for (const mine of ZONES) {
          for (const [from, to, expected] of [
            [12, 14, 200],
            [8, 10, 200],
            [11, 13, 409],
            [9, 11, 409],
            [10, 12, 409],
          ]) {
            const stay = { startDate: midnight(from, mine), endDate: midnight(to, mine) };
            const { status } = await startPayment(guest, place.id, from, to, stay);
            if (status !== expected) wrong.push({ theirs, mine, from, to, status });
          }
        }
      })
    );
    expect(wrong).toEqual([]);
  });

  test("the last night stays taken while it isn't over everywhere", async () => {
    const { guest, place } = await setUp();
    const hoursAgo = (hours: number) => new Date(Date.now() - hours * 60 * 60 * 1000);
    // In New Zealand the checkout day has begun; in Hawaii it is still the night before
    const recent = { startDate: hoursAgo(26), endDate: hoursAgo(2) };
    const older = { startDate: hoursAgo(72), endDate: hoursAgo(48) };
    await createStay(guest, place, -1, 0, recent);
    await createStay(guest, place, -3, -2, older);
    // The dates the page gives to its calendar
    const { text } = await visitor.get(`/listing/${place.id}`);
    expect(text).toContain(recent.endDate.toISOString());
    expect(text).not.toContain(older.endDate.toISOString());
  });

  test("the same goes for paying, closing days and searching", async () => {
    const { host, guest, other, place } = await setUp({ locationValue: "MT" });
    await createStay(other, place, 10, 12, {
      startDate: midnight(10, -5),
      endDate: midnight(12, -5),
    });
    const stay = { startDate: midnight(12, 5.5), endDate: midnight(14, 5.5) };
    const found = await visitor.get(
      `/?locationValue=MT&startDate=${stay.startDate.toISOString()}&endDate=${stay.endDate.toISOString()}`
    );
    expect(found.text).toContain(place.id);

    const order = await startPayment(guest, place.id, 12, 14, stay);
    const paid = await confirm(guest, await razorpay.pay(order.body.id));
    expect(paid.body).toEqual({ status: "booked" });

    const close = (from: number, to: number) =>
      host.site.post(`/api/listing/${place.id}/blocks`, {
        startDate: midnight(from, 13),
        endDate: midnight(to, 13),
      });
    expect((await close(13, 15)).status).toBe(409);
    expect((await close(14, 15)).status).toBe(200);
  });
});

describe("the idempotency key", () => {
  test("is required and must be well formed", async () => {
    const { guest, place } = await setUp();
    for (const key of ["", "short", "a".repeat(65), '{"$ne":1}aaaaaaaaaaa']) {
      expect((await startPayment(guest, place.id, 10, 12, { key })).status).toBe(400);
    }
  });

  test("the same key gives the same order, even at the same moment", async () => {
    const { guest, place } = await setUp();
    const key = randomUUID();
    const replies = await Promise.all(
      times(8, () => startPayment(guest, place.id, 10, 12, { key }))
    );
    replies.push(await startPayment(guest, place.id, 10, 12, { key }));
    expect(new Set(replies.map(({ body }) => body.id)).size).toBe(1);
    expect(await razorpay.ordersOf(place.id)).toHaveLength(1);
  });

  test("another key or another person gets another order", async () => {
    const { guest, other, place } = await setUp();
    const key = randomUUID();
    const replies = await Promise.all([
      startPayment(guest, place.id, 10, 12, { key }),
      startPayment(guest, place.id, 10, 12),
      startPayment(other, place.id, 10, 12, { key }),
    ]);
    expect(new Set(replies.map(({ body }) => body.id)).size).toBe(3);
  });

  test("can't be used for another stay or an old price", async () => {
    const { guest, place } = await setUp();
    const key = randomUUID();
    await startPayment(guest, place.id, 10, 12, { key });
    expect((await startPayment(guest, place.id, 20, 22, { key })).status).toBe(422);
    await db.listing.update({ where: { id: place.id }, data: { price: 1100 } });
    const reply = await startPayment(guest, place.id, 10, 12, { key });
    expect(reply.status).toBe(409);
    expect(reply.body.error).toContain("price has just changed");
  });

  test("a request that got stuck is taken over once", async () => {
    const { guest, place } = await setUp();
    const key = randomUUID();
    await db.orderRequest.create({
      data: {
        id: `${guest.id}:${key}`,
        listingId: place.id,
        startDate: day(10),
        endDate: day(12),
        totalPrice: 2000,
        createdAt: new Date(Date.now() - 31_000),
      },
    });
    const replies = await Promise.all(
      times(3, () => startPayment(guest, place.id, 10, 12, { key }))
    );
    expect(statuses(replies)).toEqual([200, 200, 200]);
    expect(await razorpay.ordersOf(place.id)).toHaveLength(1);
  });

  test("keys older than a day are cleared", async () => {
    const { guest, place } = await setUp();
    const id = randomUUID();
    await db.orderRequest.create({
      data: {
        id,
        listingId: place.id,
        startDate: day(1),
        endDate: day(2),
        totalPrice: 1,
        createdAt: day(-2),
      },
    });
    await startPayment(guest, place.id, 10, 12);
    expect(await db.orderRequest.count({ where: { id } })).toBe(0);
  });
});

describe("confirming a booking", () => {
  test("saves the stay, the payment and every part of the price", async () => {
    const { guest, place } = await setUp({
      cleaningFee: 500,
      discounts: [{ nights: 2, percent: 10 }],
      fees: [
        { name: "Parking & chai", amount: 100, perNight: false },
        { name: "চা-নাস্তা", amount: 50, perNight: true },
      ],
    });
    const { reply, payment } = await book(guest, place.id, 10, 12);
    expect(reply.body).toEqual({ status: "booked" });
    const [stay] = await staysAt(place.id);
    expect(stay).toMatchObject({
      userId: guest.id,
      totalPrice: 2000 - 200 + 500 + 100 + 100,
      cleaningFee: 500,
      discount: 200,
      fees: [
        { name: "Parking & chai", amount: 100 },
        { name: "চা-নাস্তা", amount: 100 },
      ],
    });
    expect(stay.startDate).toEqual(day(10));
    const paid = await db.payment.findUnique({ where: { reservationId: stay.id } });
    expect(paid).toMatchObject({
      paymentId: payment.razorpay_payment_id,
      amount: stay.totalPrice,
    });
  });

  test("a later price change doesn't change the booking", async () => {
    const { host, guest, place } = await setUp();
    const order = await startPayment(guest, place.id, 10, 12);
    await host.site.patch(`/api/listing/${place.id}`, { ...place, price: 9999 });
    await confirm(guest, await razorpay.pay(order.body.id));
    expect((await staysAt(place.id))[0].totalPrice).toBe(2000);
  });

  test("confirming again changes nothing", async () => {
    const { guest, place } = await setUp();
    const { payment } = await book(guest, place.id, 10, 12);
    const { razorpay_order_id: order, razorpay_payment_id: paid } = payment;
    const replies = await Promise.all([
      confirm(guest, payment),
      confirm(guest, payment),
      sendWebhook(order, paid),
      sendWebhook(order, paid),
    ]);
    expect(replies.map(({ body }) => body.status)).toEqual(times(4, () => "booked"));
    expect(await staysAt(place.id)).toHaveLength(1);
    expect(await razorpay.refundsOf(paid)).toBe(0);
  });

  test("needs a real payment by the same person", async () => {
    const { guest, other, place } = await setUp();
    const order = await startPayment(guest, place.id, 10, 12);
    const payment = await razorpay.pay(order.body.id);
    expect((await confirm(guest, { ...payment, razorpay_signature: "0".repeat(64) })).status).toBe(400);
    expect((await confirm(guest, { ...payment, razorpay_signature: "é".repeat(64) })).status).toBe(400);
    expect((await confirm(guest, { ...payment, razorpay_payment_id: "pay_other" })).status).toBe(400);
    expect((await confirm(guest, {})).status).toBe(400);
    expect((await confirm(other, payment)).status).toBe(400);
    expect((await confirm({ site: visitor }, payment)).status).toBe(401);
    expect((await guest.site.post("/api/reservations", undefined, { raw: "{" })).status).toBe(400);
    expect(await staysAt(place.id)).toHaveLength(0);
  });
});

describe("the webhook", () => {
  test("books even if the guest closed the tab", async () => {
    const { guest, place } = await setUp();
    const order = await startPayment(guest, place.id, 10, 12);
    const { razorpay_payment_id: paid } = await razorpay.pay(order.body.id);
    expect((await sendWebhook(order.body.id, paid)).body).toEqual({ status: "booked" });
    expect((await staysAt(place.id))[0].userId).toBe(guest.id);
  });

  test("ignores fakes and other events", async () => {
    const { guest, place } = await setUp();
    const order = await startPayment(guest, place.id, 10, 12);
    const fake = await sendWebhook(order.body.id, "pay_x", { secret: "wrong" });
    expect(fake.status).toBe(400);
    const other = await sendWebhook(order.body.id, "pay_x", { event: "payment.failed" });
    expect(other.body).toEqual({ status: "ignored" });
    expect((await visitor.post("/api/webhooks/razorpay", {})).status).toBe(400);
    expect(await staysAt(place.id)).toHaveLength(0);
  });
});

describe("at the same moment", () => {
  test("two guests pay for overlapping days: one stays, one is refunded", async () => {
    const { guest, other, place } = await setUp();
    // Also on places from before versions existed
    await db.$runCommandRaw({
      update: "Listing",
      updates: [{ q: { _id: { $oid: place.id } }, u: { $unset: { version: 1 } } }],
    });
    const orders = await Promise.all(
      times(6, (n) => startPayment([guest, other][n % 2], place.id, 10 + (n % 2), 12 + (n % 2)))
    );
    const payments = await Promise.all(orders.map(({ body }) => razorpay.pay(body.id)));
    const replies = await Promise.all(
      payments.map((payment, n) => confirm([guest, other][n % 2], payment))
    );
    expect(statuses(replies)).toEqual([200, 409, 409, 409, 409, 409]);
    const refunds = await Promise.all(
      payments.map((payment) => razorpay.refundsOf(payment.razorpay_payment_id))
    );
    // Exactly the ones that weren't booked
    expect(refunds).toEqual(replies.map(({ status }) => (status === 409 ? 1 : 0)));
    expect(await staysAt(place.id)).toHaveLength(1);
  });

  test("the host closes the days while a guest pays: only one succeeds", async () => {
    const { host, guest, place } = await setUp();
    for (const from of [10, 20, 30, 40]) {
      const order = await startPayment(guest, place.id, from, from + 2);
      const payment = await razorpay.pay(order.body.id);
      const [booked, closed] = await Promise.all([
        confirm(guest, payment),
        host.site.post(`/api/listing/${place.id}/blocks`, {
          startDate: day(from + 1),
          endDate: day(from + 3),
        }),
      ]);
      expect(statuses([booked, closed])).toEqual([200, 409]);
      expect(await razorpay.refundsOf(payment.razorpay_payment_id)).toBe(
        booked.status === 409 ? 1 : 0
      );
    }
  });

  test("the host deletes the place while a guest pays: booked, or refunded", async () => {
    for (let round = 0; round < 4; round++) {
      const { host, guest, place } = await setUp();
      const order = await startPayment(guest, place.id, 10, 12);
      const payment = await razorpay.pay(order.body.id);
      const [booked, deleted] = await Promise.all([
        confirm(guest, payment),
        host.site.delete(`/api/listing/${place.id}`),
      ]);
      expect(statuses([booked, deleted])).toEqual([200, 409]);
      expect(await staysAt(place.id)).toHaveLength(booked.status === 200 ? 1 : 0);
      expect(await razorpay.refundsOf(payment.razorpay_payment_id)).toBe(
        booked.status === 200 ? 0 : 1
      );
    }
  });

  test("the host edits the place while a guest pays: both work", async () => {
    const { host, guest, place } = await setUp();
    const order = await startPayment(guest, place.id, 10, 12);
    const payment = await razorpay.pay(order.body.id);
    const replies = await Promise.all([
      confirm(guest, payment),
      ...times(4, (n) =>
        host.site.patch(`/api/listing/${place.id}`, { ...place, title: `Title ${n}` })
      ),
    ]);
    expect(statuses(replies)).toEqual([200, 200, 200, 200, 200]);
  });
});

describe("cancelling", () => {
  const cancel = (person: { site: typeof visitor }, id: string) =>
    person.site.delete(`/api/reservations/${id}`);

  test("early enough gives the money back and frees the days", async () => {
    const { guest, place } = await setUp();
    const stay = await createStay(guest, place, 10, 12);
    expect((await cancel(guest, stay.id)).body).toEqual({ refunded: true });
    expect(await razorpay.refundsOf(stay.payment.paymentId)).toBe(1);
    expect(await staysAt(place.id)).toHaveLength(0);
    expect((await startPayment(guest, place.id, 10, 12)).status).toBe(200);
    const kept = await db.bookingOrder.findUnique({ where: { id: stay.payment.orderId } });
    expect(kept).toMatchObject({ status: "refunded", paymentId: stay.payment.paymentId });
  });

  test("less than 48 hours before gives nothing back", async () => {
    const { guest, place } = await setUp();
    const stay = await createStay(guest, place, 1, 3);
    expect((await cancel(guest, stay.id)).body).toEqual({ refunded: false });
    expect(await razorpay.refundsOf(stay.payment.paymentId)).toBe(0);
  });

  test("the host always refunds", async () => {
    const { host, guest, place } = await setUp();
    const stay = await createStay(guest, place, 1, 3);
    expect((await cancel(host, stay.id)).body).toEqual({ refunded: true });
    expect(await razorpay.refundsOf(stay.payment.paymentId)).toBe(1);
  });

  test("isn't possible once the stay has started, or for others", async () => {
    const { host, guest, other, place } = await setUp();
    const started = await createStay(guest, place, -1, 2);
    const coming = await createStay(guest, place, 10, 12);
    expect((await cancel(guest, started.id)).status).toBe(409);
    expect((await cancel(host, started.id)).status).toBe(409);
    expect((await cancel(other, coming.id)).status).toBe(404);
    expect((await cancel({ site: visitor }, coming.id)).status).toBe(401);
    expect((await cancel(guest, "nonsense")).status).toBe(400);
    expect(await staysAt(place.id)).toHaveLength(2);
  });

  test("a failed refund cancels nothing, and can be tried again", async () => {
    const { guest, place } = await setUp();
    const stay = await createStay(guest, place, 10, 12);
    await razorpay.failNext(stay.payment.paymentId);
    expect((await cancel(guest, stay.id)).status).toBe(502);
    expect(await staysAt(place.id)).toHaveLength(1);
    expect((await cancel(guest, stay.id)).status).toBe(200);
  });

  test("a late webhook doesn't book it again", async () => {
    const { guest, place } = await setUp();
    const { payment } = await book(guest, place.id, 10, 12);
    const [stay] = await staysAt(place.id);
    await cancel(guest, stay.id);
    const late = await sendWebhook(payment.razorpay_order_id, payment.razorpay_payment_id);
    expect(late.body).toEqual({ status: "refunded" });
    expect(await staysAt(place.id)).toHaveLength(0);
  });

  test("twice at once refunds once", async () => {
    const { guest, place } = await setUp();
    const stay = await createStay(guest, place, 10, 12);
    const replies = await Promise.all([cancel(guest, stay.id), cancel(guest, stay.id)]);
    expect(replies.every(({ status }) => [200, 404].includes(status))).toBe(true);
    expect(await razorpay.refundsOf(stay.payment.paymentId)).toBe(1);
  });
});

describe("payment details", () => {
  test("are only for the guest who paid", async () => {
    const { host, guest, place } = await setUp();
    const stay = await createStay(guest, place, 10, 12);
    const path = `/api/payment/${stay.id}`;
    expect((await guest.site.get(path)).body).toMatchObject({ id: stay.payment.paymentId });
    expect((await host.site.get(path)).status).toBe(404);
    expect((await visitor.get(path)).status).toBe(401);
    expect((await guest.site.get("/api/payment/nonsense")).status).toBe(404);
  });
});
