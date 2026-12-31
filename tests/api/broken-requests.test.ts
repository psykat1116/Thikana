import { expect, test } from "bun:test";

import { visitor } from "../support/client";
import { createPerson, createPlace, createReview, createStay } from "../support/data";

const BODIES = ["", "{", "null", "[]", "5", '"text"', '{"name":{"$ne":1}}'];

test("no route breaks on a broken request", async () => {
  const [host, guest] = await Promise.all([createPerson(), createPerson()]);
  const place = await createPlace(host);
  const stay = await createStay(guest, place, -5, -3);
  await createReview(stay, 5);
  const { body: list } = await guest.site.post("/api/wishlists", { name: "List" });

  const routes: [typeof host, string, string][] = [
    [host, "POST", "/api/listing"],
    [host, "PATCH", `/api/listing/${place.id}`],
    [host, "POST", `/api/listing/${place.id}/blocks`],
    [host, "PATCH", "/api/profile"],
    [host, "POST", "/api/cohosts"],
    [host, "PUT", `/api/reviews/${stay.id}/reply`],
    [guest, "POST", "/api/order"],
    [guest, "POST", "/api/reservations"],
    [guest, "POST", "/api/reviews"],
    [guest, "POST", "/api/wishlists"],
    [guest, "PATCH", `/api/wishlists/${list.id}`],
    [guest, "POST", "/api/register"],
    [guest, "POST", "/api/webhooks/razorpay"],
  ];
  const replies = await Promise.all(
    routes.flatMap(([person, method, path]) =>
      BODIES.map(async (raw) => {
        const { status } = await person.site.send(method, path, {
          raw,
          headers: { "idempotency-key": crypto.randomUUID() },
        });
        return [method, path, raw, status] as const;
      })
    )
  );
  expect(replies.filter(([, , , status]) => status !== 400)).toEqual([]);
});

test("no route breaks on an id that isn't one", async () => {
  const { site } = await createPerson();
  const routes = [
    ["PATCH", "/api/listing/x"],
    ["DELETE", "/api/listing/x"],
    ["POST", "/api/listing/x/blocks"],
    ["DELETE", "/api/listing/x/blocks/x"],
    ["POST", "/api/favourites/x"],
    ["DELETE", "/api/favourites/x"],
    ["PATCH", "/api/cohosts/x"],
    ["DELETE", "/api/cohosts/x"],
    ["PATCH", "/api/wishlists/x"],
    ["DELETE", "/api/wishlists/x"],
    ["DELETE", "/api/reservations/x"],
    ["GET", "/api/payment/x"],
    ["PUT", "/api/reviews/x/reply"],
    ["GET", "/trips/x/calendar"],
    ["GET", "/embed/x"],
  ];
  for (const [method, path] of routes) {
    const raw = method === "GET" ? undefined : "{}";
    const { status } = await site.send(method, path, { raw });
    expect([400, 404]).toContain(status);
  }
  for (const path of [
    "/listing/x",
    "/properties/x",
    "/properties/x/calendar",
    "/trips/x",
    "/trips/x/receipt",
    "/favourites/x",
    "/wishlists/x",
  ]) {
    expect((await site.get(path)).status).toBeLessThan(500);
  }
});

test("unknown pages say so", async () => {
  expect((await visitor.get("/nothing-here")).status).toBe(404);
});
