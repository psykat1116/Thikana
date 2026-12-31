import { describe, expect, test } from "bun:test";

import { db } from "../support/db";
import { visitor } from "../support/client";
import {
  createPerson,
  createPlace,
  createReview,
  createStay,
  day,
  formFor,
  NO_ID,
  PHOTO,
} from "../support/data";

const PIN = [21.626789, 87.507654];
const PIN_TEXT = /21\.626789|87\.507654/;

const form = {
  title: "River house",
  description: "Quiet, near the water.",
  category: "Lake",
  locationValue: "IN",
  images: [PHOTO],
  guestCount: 4,
  roomCount: 2,
  bathroomCount: 1,
  price: "2500",
  pin: PIN,
  amenities: ["Wifi"],
  checkInTime: "14:00",
  checkOutTime: "11:00",
};

describe("creating a place", () => {
  test("saves it for whoever is logged in", async () => {
    const [host, other] = await Promise.all([createPerson(), createPerson()]);
    const reply = await host.site.post("/api/listing", { ...form, userId: other.id });
    expect(reply.status).toBe(201);
    expect(reply.body).toMatchObject({ userId: host.id, price: 2500, title: "River house" });
    expect(await host.site.read("/properties")).toContain("River house");
    expect(await other.site.read("/properties")).not.toContain("River house");
  });

  test("the reply has no exact pin and no version", async () => {
    const host = await createPerson();
    const { body } = await host.site.post("/api/listing", form);
    expect(body).not.toContainAnyKeys(["pin", "version"]);
  });

  test("needs a login and valid details", async () => {
    const { site } = await createPerson();
    expect((await visitor.post("/api/listing", form)).status).toBe(401);
    expect((await site.post("/api/listing", { ...form, price: 0 })).status).toBe(400);
    expect((await site.post("/api/listing")).status).toBe(400);
  });
});

describe("changing a place", () => {
  test("only its host can", async () => {
    const [host, other] = await Promise.all([createPerson(), createPerson()]);
    const place = await createPlace(host);
    const path = `/api/listing/${place.id}`;
    const changed = formFor(place, { title: "New title" });
    expect((await visitor.patch(path, changed)).status).toBe(401);
    expect((await other.site.patch(path, changed)).status).toBe(404);
    expect((await host.site.patch(path, changed)).status).toBe(200);
    expect((await db.listing.findUnique({ where: { id: place.id } }))!.title).toBe("New title");
    expect(await other.site.read(`/properties/${place.id}`)).not.toContain("Edit listing");
  });

  test("details can be removed, and what isn't sent stays", async () => {
    const host = await createPerson();
    const place = await createPlace(host, { city: "Digha", cleaningFee: 300, pin: PIN });
    const { pin, ...rest } = place;
    await host.site.patch(`/api/listing/${place.id}`, formFor(rest, { city: "" }));
    const after = await db.listing.findUnique({ where: { id: place.id } });
    expect(after).toMatchObject({ city: null, cleaningFee: 300, pin });
  });

  test("bad ids are refused", async () => {
    const { site } = await createPerson();
    expect((await site.patch("/api/listing/nonsense", form)).status).toBe(400);
    expect((await site.patch(`/api/listing/${NO_ID}`, form)).status).toBe(404);
  });
});

describe("deleting a place", () => {
  test("only its host can, and everything on it goes too", async () => {
    const [host, guest] = await Promise.all([createPerson(), createPerson()]);
    const place = await createPlace(host);
    const stay = await createStay(guest, place, -10, -8);
    await createReview(stay, 5);
    await db.blockedDate.create({
      data: { listingId: place.id, startDate: day(5), endDate: day(6) },
    });
    const path = `/api/listing/${place.id}`;
    expect((await visitor.delete(path)).status).toBe(401);
    await guest.site.delete(path);
    expect(await db.listing.count({ where: { id: place.id } })).toBe(1);

    expect((await host.site.delete(path)).status).toBe(200);
    const where = { listingId: place.id };
    expect(
      await Promise.all([
        db.listing.count({ where: { id: place.id } }),
        db.reservation.count({ where }),
        db.review.count({ where }),
        db.blockedDate.count({ where }),
        db.payment.count({ where: { reservationId: stay.id } }),
      ])
    ).toEqual([0, 0, 0, 0, 0]);
  });

  test("isn't possible while guests are coming", async () => {
    const [host, guest] = await Promise.all([createPerson(), createPerson()]);
    const place = await createPlace(host);
    await createStay(guest, place, 5, 7);
    const reply = await host.site.delete(`/api/listing/${place.id}`);
    expect(reply.status).toBe(409);
    expect(await db.reservation.count({ where: { listingId: place.id } })).toBe(1);
  });

  test("bad ids are refused", async () => {
    const { site } = await createPerson();
    expect((await site.delete("/api/listing/nonsense")).status).toBe(400);
  });
});

describe("the exact location", () => {
  const setUp = async () => {
    const [host, guest, other] = await Promise.all([
      createPerson(),
      createPerson(),
      createPerson(),
    ]);
    const place = await createPlace(host, { pin: PIN, locationValue: "BT" });
    return { host, guest, other, place, path: `/listing/${place.id}` };
  };

  test("is only for the host and booked guests", async () => {
    const { host, guest, other, place, path } = await setUp();
    await createStay(guest, place, 20, 22);
    const sees = async (site: typeof visitor) => PIN_TEXT.test((await site.get(path)).text);
    expect(await sees(host.site)).toBe(true);
    expect(await sees(guest.site)).toBe(true);
    expect(await sees(other.site)).toBe(false);
    expect(await sees(visitor)).toBe(false);
  });

  test("isn't on any other public page", async () => {
    const { host, place } = await setUp();
    for (const path of [
      "/?locationValue=BT",
      "/?locationValue=BT&view=map",
      `/embed/${place.id}`,
    ]) {
      const { text } = await visitor.get(path);
      expect(text).toContain("Test place");
      expect(text).not.toMatch(PIN_TEXT);
    }
    // Not even to the host on the public map
    expect((await host.site.get("/?locationValue=BT&view=map")).text).not.toMatch(PIN_TEXT);
  });
});

describe("the listing page", () => {
  test("shows the details and leaves out what the host didn't say", async () => {
    const host = await createPerson();
    const place = await createPlace(host, {
      title: "Hill cabin",
      city: "Darjeeling",
      beds: 3,
      amenities: ["Wifi"],
      checkInTime: "15:00",
      petsAllowed: false,
    });
    const page = await visitor.read(`/listing/${place.id}`);
    for (const text of ["Hill cabin", "Darjeeling, India", "3 beds", "Wifi", "3:00 pm", "No pets"]) {
      expect(page).toContain(text);
    }
    expect(page).not.toMatch(/smoking/i);
  });

  test("never gives away the host's email", async () => {
    const host = await createPerson();
    const place = await createPlace(host);
    const { text } = await visitor.get(`/listing/${place.id}`);
    expect(text).not.toContain(host.email);
    expect(text).not.toContain("favouriteIds");
  });

  test("text from a host can't run as code", async () => {
    const host = await createPerson();
    const evil = "<img src=x onerror=alert(1)>";
    const place = await createPlace(host, { title: evil, description: evil });
    for (const path of [`/listing/${place.id}`, `/embed/${place.id}`]) {
      expect((await visitor.get(path)).text).not.toContain("<img src=x");
    }
  });

  test("links to places that don't exist explain it", async () => {
    for (const id of ["nonsense", NO_ID]) {
      const { status } = await visitor.get(`/listing/${id}`);
      expect(status).toBeLessThan(500);
    }
  });
});

describe("the embed card", () => {
  test("is safe to show on other websites", async () => {
    const place = await createPlace(await createPerson(), { price: 1234 });
    const { status, text, headers } = await visitor.get(`/embed/${place.id}`);
    expect(status).toBe(200);
    expect(text).toContain("₹1,234");
    expect(text).not.toContain("<script");
    expect(headers.get("content-security-policy")).toContain("default-src 'none'");
  });

  test("says when a place is gone", async () => {
    expect((await visitor.get(`/embed/${NO_ID}`)).status).toBe(404);
    expect((await visitor.get("/embed/nonsense")).status).toBe(404);
  });
});

describe("closing days", () => {
  const setUp = async () => {
    const [host, other] = await Promise.all([createPerson(), createPerson()]);
    const place = await createPlace(host);
    const path = `/api/listing/${place.id}/blocks`;
    const period = (from: number, to: number) => ({ startDate: day(from), endDate: day(to) });
    return { host, other, place, path, period };
  };

  test("works, and they can be opened again", async () => {
    const { host, other, place, path, period } = await setUp();
    expect((await host.site.post(path, period(10, 13))).status).toBe(200);
    const [block] = await db.blockedDate.findMany({ where: { listingId: place.id } });
    expect((await other.site.delete(`${path}/${block.id}`)).status).toBe(404);
    expect((await visitor.delete(`${path}/${block.id}`)).status).toBe(401);
    expect((await host.site.delete(`${path}/${block.id}`)).status).toBe(200);
    expect((await host.site.delete(`${path}/${block.id}`)).status).toBe(404);
  });

  test("only the host can", async () => {
    const { other, path, period } = await setUp();
    expect((await visitor.post(path, period(10, 13))).status).toBe(401);
    expect((await other.site.post(path, period(10, 13))).status).toBe(404);
  });

  test("refuses periods that make no sense", async () => {
    const { host, path, period } = await setUp();
    for (const body of [
      undefined,
      {},
      { startDate: "x", endDate: {} },
      period(13, 10),
      period(10, 10),
      period(-9, -5),
      period(1, 900),
    ]) {
      expect((await host.site.post(path, body)).status).toBe(400);
    }
  });

  test("can't overlap a booking or another closed period", async () => {
    const { host, other, place, path, period } = await setUp();
    await createStay(other, place, 20, 23);
    expect((await host.site.post(path, period(22, 25))).status).toBe(409);
    expect((await host.site.post(path, period(23, 25))).status).toBe(200);
    expect((await host.site.post(path, period(24, 27))).status).toBe(409);
  });

  test("the public calendar doesn't say why days are taken", async () => {
    const { host, other, place, path, period } = await setUp();
    const stay = await createStay(other, place, 20, 23);
    await host.site.post(path, period(30, 32));
    const { text } = await visitor.get(`/listing/${place.id}`);
    expect(text).not.toContain(stay.id);
    expect(text).not.toContain(other.id);
  });
});
