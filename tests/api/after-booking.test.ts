import { describe, expect, test } from "bun:test";

import { db } from "../support/db";
import { visitor } from "../support/client";
import {
  createPerson,
  createPlace,
  createReview,
  createStay,
  day,
  DAY,
  NO_ID,
} from "../support/data";

const setUp = async (data: Parameters<typeof createPlace>[1] = {}) => {
  const [host, guest, other] = await Promise.all([
    createPerson({ name: "Hema Host" }),
    createPerson({ name: "Gita Guest" }),
    createPerson(),
  ]);
  return { host, guest, other, place: await createPlace(host, data) };
};

describe("trips", () => {
  const PIN = [21.626789, 87.507654];

  test("a trip page is only for its guest", async () => {
    const { host, guest, other, place } = await setUp({ title: "River house", pin: PIN });
    const stay = await createStay(guest, place, 10, 12);
    const path = `/trips/${stay.id}`;
    const own = await guest.site.get(path);
    expect(own.text).toContain("River house");
    expect(own.text).toContain("21.626789");
    for (const site of [host.site, other.site]) {
      const { text } = await site.get(path);
      expect(text).toContain("Trip not found");
      expect(text).not.toContain("21.626789");
      expect(await site.read(`${path}/receipt`)).toContain("Receipt not found");
      expect((await site.get(`${path}/calendar`)).status).toBe(404);
    }
    expect(await guest.site.read("/trips/nonsense")).toContain("Trip not found");
  });

  test("the lists show the right stays to the right people", async () => {
    const { host, guest, other, place } = await setUp({ title: "River house" });
    await createStay(guest, place, 10, 12);
    expect(await guest.site.read("/trips")).toContain("River house");
    expect(await host.site.read("/reservation")).toContain("River house");
    expect(await guest.site.read("/reservation")).not.toContain("River house");
    expect(await other.site.read("/trips")).not.toContain("River house");
  });

  test("the receipt shows what was paid, not today's prices", async () => {
    const { guest, place } = await setUp({ price: 9999 });
    const stay = await createStay(guest, place, 10, 12, {
      totalPrice: 2450,
      cleaningFee: 500,
      discount: 200,
      fees: [{ name: "Parking", amount: 150 }],
    });
    const page = await guest.site.read(`/trips/${stay.id}/receipt`);
    for (const text of ["Gita Guest", "Hema Host", "₹2,000", "-₹200", "₹500", "Parking", "₹2,450", stay.payment.paymentId]) {
      expect(page).toContain(text);
    }
    expect(page).not.toContain("9,999");
  });

  test("the calendar file can be downloaded", async () => {
    const { guest, place } = await setUp({ checkInTime: "14:00", checkOutTime: "11:00" });
    const stay = await createStay(guest, place, 10, 12);
    const { status, text, headers } = await guest.site.get(`/trips/${stay.id}/calendar`);
    expect(status).toBe(200);
    expect(headers.get("content-type")).toContain("text/calendar");
    expect(headers.get("cache-control")).toContain("no-store");
    const date = day(10).toISOString().slice(0, 10).replaceAll("-", "");
    expect(text).toContain(`DTSTART:${date}T140000`);
  });

  test("days are right for a guest from another time zone", async () => {
    // Midnight in India is the evening before on the server
    const { guest, place } = await setUp();
    const midnight = (date: string) => new Date(`${date}T00:00:00+05:30`);
    const stay = await createStay(guest, place, 0, 1, {
      startDate: midnight("2027-03-10"),
      endDate: midnight("2027-03-12"),
    });
    expect(await guest.site.read(`/trips/${stay.id}`)).toContain("Wed, 10 Mar 2027");
    expect(await guest.site.read(`/trips/${stay.id}/receipt`)).toContain("10 March 2027");
    expect(await guest.site.read("/trips")).toMatch(/10 Mar +– +12 Mar 2027/);
  });
});

describe("reviews", () => {
  const review = (stay: { id: string }, changes: object = {}) => ({
    reservationId: stay.id,
    rating: 5,
    comment: "Wonderful stay",
    ...changes,
  });

  test("a guest can write one after the stay and change it", async () => {
    const { guest, place } = await setUp();
    const stay = await createStay(guest, place, -5, -3);
    const send = (changes: object) => guest.site.post("/api/reviews", review(stay, changes));
    expect((await send({ cleanliness: 4 })).status).toBe(200);
    expect((await send({ rating: 3, comment: "On second thought" })).status).toBe(200);
    const saved = await db.review.findMany({ where: { listingId: place.id } });
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ rating: 3, cleanliness: null });
    const { text } = await visitor.get(`/listing/${place.id}`);
    expect(text).toContain("On second thought");
    expect(text).not.toContain(guest.email);
  });

  test("not before the stay is over, not by others, not for your own place", async () => {
    const { host, guest, other, place } = await setUp();
    const past = await createStay(guest, place, -5, -3);
    const now = await createStay(guest, place, -1, 2);
    const own = await createStay(host, place, -9, -7);
    expect((await visitor.post("/api/reviews", review(past))).status).toBe(401);
    expect((await other.site.post("/api/reviews", review(past))).status).toBe(404);
    expect((await guest.site.post("/api/reviews", review(now))).status).toBe(409);
    expect((await host.site.post("/api/reviews", review(own))).status).toBe(403);
  });

  test("refuses bad values", async () => {
    const { guest, place } = await setUp();
    const stay = await createStay(guest, place, -5, -3);
    for (const changes of [
      { rating: 0 },
      { rating: 6 },
      { rating: 4.5 },
      { rating: "5" },
      { comment: " " },
      { comment: "a".repeat(1001) },
      { comment: { $ne: 1 } },
      { cleanliness: 6 },
      { location: 2.5 },
      { value: "5" },
      { reservationId: "nonsense" },
      { reservationId: { $ne: 1 } },
    ]) {
      expect((await guest.site.post("/api/reviews", review(stay, changes))).status).toBe(400);
    }
    expect((await guest.site.post("/api/reviews")).status).toBe(400);
  });

  test("twice at the same moment is still one review", async () => {
    const { guest, place } = await setUp();
    const stay = await createStay(guest, place, -5, -3);
    const replies = await Promise.all(
      [1, 2, 3, 4].map((rating) => guest.site.post("/api/reviews", review(stay, { rating })))
    );
    expect(replies.every(({ status }) => status === 200)).toBe(true);
    expect(await db.review.count({ where: { listingId: place.id } })).toBe(1);
  });

  test("the average and the badge follow the reviews", async () => {
    const { host, guest, place } = await setUp();
    for (let n = 0; n < 10; n++) {
      await createReview(await createStay(guest, place, -40 + n * 3, -39 + n * 3), n ? 5 : 4);
    }
    const page = await visitor.read(`/listing/${place.id}`);
    expect(page).toContain("4.9");
    expect(page).toContain("10 reviews");
    expect(page).toContain("Top-rated host");
    expect(await host.site.read("/dashboard")).toContain("from 10 reviews");
  });

  test("the host can reply, and take it back", async () => {
    const { host, guest, other, place } = await setUp();
    const stay = await createStay(guest, place, -5, -3);
    await createReview(stay, 5);
    const path = `/api/reviews/${stay.id}/reply`;
    const reply = (site: typeof visitor, text: unknown) => site.put(path, { reply: text });
    expect((await reply(visitor, "Hi")).status).toBe(401);
    expect((await reply(guest.site, "Hi")).status).toBe(404);
    expect((await reply(other.site, "Hi")).status).toBe(404);
    expect((await reply(host.site, 5)).status).toBe(400);
    expect((await reply(host.site, "a".repeat(1001))).status).toBe(400);
    expect((await host.site.put("/api/reviews/nonsense/reply", { reply: "Hi" })).status).toBe(404);

    expect((await reply(host.site, " Come again! ")).status).toBe(200);
    expect(await visitor.read(`/listing/${place.id}`)).toContain("Come again!");
    // Changing the review keeps the reply
    await guest.site.post("/api/reviews", review(stay, { rating: 4 }));
    expect((await db.review.findUnique({ where: { id: stay.id } }))!.reply).toBe("Come again!");

    expect((await reply(host.site, " ")).status).toBe(200);
    expect(await visitor.read(`/listing/${place.id}`)).not.toContain("Reply from the host");
  });
});

describe("saved places", () => {
  const saved = async (id: string) =>
    (await db.user.findUnique({ where: { id } }))!.favouriteIds;

  test("can be saved and removed", async () => {
    const { guest, place } = await setUp({ title: "River house" });
    const path = `/api/favourites/${place.id}`;
    expect((await visitor.post(path)).status).toBe(401);
    expect((await visitor.delete(path)).status).toBe(401);
    expect((await guest.site.post(path)).status).toBe(200);
    expect(await guest.site.read("/favourites")).toContain("River house");
    expect((await guest.site.delete(path)).status).toBe(200);
    expect(await saved(guest.id)).toEqual([]);
  });

  test("saving twice counts once", async () => {
    const { guest, place } = await setUp();
    await guest.site.post(`/api/favourites/${place.id}`);
    await guest.site.post(`/api/favourites/${place.id}`);
    expect(await saved(guest.id)).toEqual([place.id]);
  });

  test("saving several at the same moment keeps them all", async () => {
    const { host, guest } = await setUp();
    const places = await Promise.all([1, 2, 3, 4].map(() => createPlace(host)));
    await Promise.all(places.map(({ id }) => guest.site.post(`/api/favourites/${id}`)));
    expect((await saved(guest.id)).sort()).toEqual(places.map(({ id }) => id).sort());
  });

  test("only real places can be saved", async () => {
    const { guest } = await setUp();
    expect((await guest.site.post("/api/favourites/nonsense")).status).toBe(400);
    expect((await guest.site.post(`/api/favourites/${NO_ID}`)).status).toBe(404);
    expect((await guest.site.delete("/api/favourites/nonsense")).status).toBe(400);
    expect(await saved(guest.id)).toEqual([]);
  });
});

describe("wishlists", () => {
  const withList = async () => {
    const people = await setUp({ title: "River house", pin: [21.626789, 87.507654] });
    const { body } = await people.guest.site.post("/api/wishlists", { name: "Summer" });
    return { ...people, id: body.id as string, path: `/api/wishlists/${body.id}` };
  };
  const list = (id: string) => db.wishlist.findUnique({ where: { id } });

  test("need a login and a good name", async () => {
    const { site } = await createPerson();
    expect((await visitor.post("/api/wishlists", { name: "A" })).status).toBe(401);
    for (const name of [undefined, " ", "a".repeat(61), {}]) {
      expect((await site.post("/api/wishlists", { name })).status).toBe(400);
    }
  });

  test("belong to one person", async () => {
    const { other, id, path } = await withList();
    for (const body of [{ name: "Mine" }, { shared: true }]) {
      expect((await visitor.patch(path, body)).status).toBe(401);
      expect((await other.site.patch(path, body)).status).toBe(404);
    }
    expect((await other.site.delete(path)).status).toBe(404);
    expect(await other.site.read(`/favourites/${id}`)).toContain("List not found");
    expect((await list(id))!.name).toBe("Summer");
  });

  test("adding a place saves it too, once", async () => {
    const { guest, place, id, path } = await withList();
    const add = (listingId: unknown) => guest.site.patch(path, { listingId, saved: true });
    await add(place.id);
    await add(place.id);
    expect((await list(id))!.listingIds).toEqual([place.id]);
    expect((await db.user.findUnique({ where: { id: guest.id } }))!.favouriteIds).toEqual([place.id]);
    expect((await add(NO_ID)).status).toBe(404);
    expect((await add({})).status).toBe(400);
    expect((await guest.site.patch(path, {})).status).toBe(400);
  });

  test("two places added at the same moment are both kept", async () => {
    const { host, guest, place, id, path } = await withList();
    const second = await createPlace(host);
    await Promise.all(
      [place, second].map((item) =>
        guest.site.patch(path, { listingId: item.id, saved: true })
      )
    );
    expect((await list(id))!.listingIds.sort()).toEqual([place.id, second.id].sort());
  });

  test("removing the heart takes it out of the lists", async () => {
    const { guest, place, id, path } = await withList();
    await guest.site.patch(path, { listingId: place.id, saved: true });
    await guest.site.delete(`/api/favourites/${place.id}`);
    expect((await list(id))!.listingIds).toEqual([]);
  });

  test("a shared list is public until sharing stops", async () => {
    const { guest, place, path } = await withList();
    await guest.site.patch(path, { listingId: place.id, saved: true });
    const share = async (shared: boolean) =>
      (await guest.site.patch(path, { shared })).body.shareId;
    const first = await share(true);
    expect(await share(true)).toBe(first);

    const { text } = await visitor.get(`/wishlists/${first}`);
    expect(text).toContain("River house");
    expect(text).toContain("noindex");
    // First name only, no email, no exact spot
    expect(text).toContain("A wishlist by Gita");
    expect(text).not.toMatch(/Gita Guest|21\.626789/);
    expect(text).not.toContain(guest.email);

    expect(await share(false)).toBeNull();
    expect(await visitor.read(`/wishlists/${first}`)).not.toContain("River house");
    expect(await share(true)).not.toBe(first);
    expect(await visitor.read("/wishlists/null")).toContain("isn’t shared");
  });

  test("can be renamed and deleted; the places stay saved", async () => {
    const { guest, place, id, path } = await withList();
    await guest.site.patch(path, { listingId: place.id, saved: true });
    await guest.site.patch(path, { name: " Winter " });
    expect((await list(id))!.name).toBe("Winter");
    expect((await guest.site.delete(path)).status).toBe(200);
    expect(await list(id)).toBeNull();
    expect(await guest.site.read("/favourites")).toContain("River house");
  });

  test("a deleted place disappears without an error", async () => {
    const { host, guest, place, id, path } = await withList();
    await guest.site.patch(path, { listingId: place.id, saved: true });
    await host.site.delete(`/api/listing/${place.id}`);
    expect(await guest.site.read(`/favourites/${id}`)).toContain("0 places");
  });
});

describe("the dashboard", () => {
  test("adds up what the host earned", async () => {
    const { host, guest, other, place } = await setUp({ title: "River house" });
    await createStay(guest, place, -20, -10, { totalPrice: 12345 });
    await createStay(guest, place, -420, -415, { totalPrice: 77777 }); // Too long ago
    await createStay(guest, place, 10, 12, { totalPrice: 4321 });
    await createStay(guest, await createPlace(other), -20, -10, { totalPrice: 55555 });

    const page = await host.site.read("/dashboard");
    expect(page).toContain("₹12,345");
    expect(page).toContain("₹4,321");
    expect(page).toContain("11%"); // 10 of 90 nights
    expect(page).toContain("Gita Guest");
    expect(page).not.toMatch(/77,777|55,555/);
    expect(page).not.toContain(guest.email);
  });

  test("counts nights inside the period only, and splits them over all places", async () => {
    const { host, guest, place } = await setUp();
    await createPlace(host);
    // 9 of these nights are in the last 90 days, and there are 2 × 90 nights
    await createStay(guest, place, -100, -81);
    expect(await host.site.read("/dashboard")).toMatch(/Occupancy +5%/);
  });

  test("a new host sees that there is nothing yet", async () => {
    const { site } = await createPerson();
    expect(await site.read("/dashboard")).toContain("Nothing to show yet");
  });

  test("shows the days a guest from another time zone chose", async () => {
    const { host, guest, place } = await setUp();
    // Midnight in India, some days from now
    const midnight = (offset: number) => new Date(day(offset).getTime() - 5.5 * 60 * 60 * 1000);
    await createStay(guest, place, 0, 1, { startDate: midnight(10), endDate: midnight(12) });
    const label = (offset: number) =>
      new Date(day(offset).getTime() + DAY / 2).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      });
    const page = await host.site.read("/dashboard");
    expect(page).toContain(`${label(10).replace("Sept", "Sep")} –`);
  });
});
