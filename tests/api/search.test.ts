import { beforeAll, describe, expect, test } from "bun:test";

import { visitor } from "../support/client";
import { db } from "../support/db";
import {
  createPerson,
  createPlace,
  createReview,
  createStay,
  day,
} from "../support/data";

// Only these tests use Iceland, so other places don't get in the way
const COUNTRY = "IS";
const names = ["Alpha", "Bravo", "Charlie", "Delta"];

const search = async (query: Record<string, string> = {}) => {
  const page = await visitor.read(
    `/?${new URLSearchParams({ locationValue: COUNTRY, ...query })}`
  );
  // In the order they are shown
  return names
    .filter((name) => page.includes(name))
    .sort((a, b) => page.indexOf(a) - page.indexOf(b));
};

let hostId: string;

beforeAll(async () => {
  const [host, guest] = await Promise.all([createPerson(), createPerson()]);
  hostId = host.id;
  const make = (title: string, minute: number, data: object) =>
    createPlace(host, {
      title,
      locationValue: COUNTRY,
      createdAt: new Date(Date.UTC(2026, 0, 1, 0, minute)),
      ...data,
    });
  const alpha = await make("Alpha", 1, { price: 1000, guestCount: 2, category: "Beach" });
  const bravo = await make("Bravo", 2, { price: 3000, guestCount: 4, roomCount: 3 });
  const charlie = await make("Charlie", 3, { price: 2000, bathroomCount: 3, category: "Lake" });
  await make("Delta", 4, { price: 500, category: "Lake" });

  await createReview(await createStay(guest, alpha, -10, -8), 4);
  await createReview(await createStay(guest, bravo, -10, -8), 5);
  await createReview(await createStay(guest, charlie, -10, -8), 5);
  await createReview(await createStay(guest, charlie, -20, -18), 5);
  await createStay(guest, alpha, 10, 13);
  await db.blockedDate.create({
    data: { listingId: bravo.id, startDate: day(10), endDate: day(13) },
  });
});

test("the newest places come first", async () => {
  expect(await search()).toEqual(["Delta", "Charlie", "Bravo", "Alpha"]);
});

test.each<[Record<string, string>, string[]]>([
  [{ sort: "price_asc" }, ["Delta", "Alpha", "Charlie", "Bravo"]],
  [{ sort: "price_desc" }, ["Bravo", "Charlie", "Alpha", "Delta"]],
  // More reviews win a tie, and places without any come last
  [{ sort: "rating" }, ["Charlie", "Bravo", "Alpha", "Delta"]],
  [{ sort: "nonsense" }, ["Delta", "Charlie", "Bravo", "Alpha"]],
])("sorting by %o", async (query, expected) => {
  expect(await search(query)).toEqual(expected);
});

test.each<[Record<string, string>, string[]]>([
  [{ category: "Lake" }, ["Delta", "Charlie"]],
  [{ guestCount: "3" }, ["Bravo"]],
  [{ roomCount: "2" }, ["Bravo"]],
  [{ bathroomCount: "2" }, ["Charlie"]],
  [{ minPrice: "1000" }, ["Charlie", "Bravo", "Alpha"]],
  [{ maxPrice: "1000" }, ["Delta", "Alpha"]],
  [{ minPrice: "900", maxPrice: "2000" }, ["Charlie", "Alpha"]],
  [{ category: "Castles" }, []],
  [{ category: "Lake", maxPrice: "600" }, ["Delta"]],
])("filtering by %o", async (query, expected) => {
  expect(await search(query)).toEqual(expected);
});

describe("dates", () => {
  const dates = (from: number, to: number) => ({
    startDate: day(from).toISOString(),
    endDate: day(to).toISOString(),
  });

  test("hide places that are booked or closed", async () => {
    expect(await search(dates(11, 12))).toEqual(["Delta", "Charlie"]);
    expect(await search(dates(9, 14))).toEqual(["Delta", "Charlie"]);
  });

  test("arriving on a checkout day is fine", async () => {
    expect(await search(dates(13, 15))).toHaveLength(4);
    expect(await search(dates(8, 10))).toHaveLength(4);
  });

  test("that make no sense are ignored", async () => {
    expect(await search(dates(12, 11))).toHaveLength(4);
    expect(await search({ startDate: "soon", endDate: "later" })).toHaveLength(4);
  });
});

test("junk in the address doesn't break the page", async () => {
  for (const query of [
    "minPrice=abc&maxPrice=-5",
    "guestCount=99999999999999",
    "guestCount=1&guestCount=2",
    "category=Beach&category=Lake",
    "locationValue=IS&locationValue=IN",
    "startDate=x&startDate=y&endDate=z",
    "sort=price_asc&sort=rating",
    "userId=nonsense",
    "userId[$ne]=1",
    "view=map&view=list",
  ]) {
    const { status, text } = await visitor.get(`/?${query}`);
    expect([query, status]).toEqual([query, 200]);
    expect(text).toContain('href="/listing/');
  }
});

test("nothing found says so", async () => {
  expect(await visitor.read(`/?locationValue=${COUNTRY}&minPrice=900000`)).toContain(
    "No exact matches"
  );
});

test("the map gets a rough spot for every place that has one", async () => {
  const place = await createPlace(
    { id: hostId },
    { title: "Echo", locationValue: "GL", pin: [64.181234, -51.694567] }
  );
  const { text } = await visitor.get("/?locationValue=GL&view=map");
  expect(text).toContain(place.id);
  expect(text).toContain("64.18");
  expect(text).not.toContain("64.181234");
});

describe("recently viewed", () => {
  const home = (cookie: string, path = "/") =>
    visitor.read(path, { cookie: `recent=${cookie}` });

  test("shows places from the cookie, in that order", async () => {
    const host = { id: hostId };
    const one = await createPlace(host, { title: "Seen first" });
    const two = await createPlace(host, { title: "Seen second" });
    const page = await home(`${two.id}.${one.id}`);
    const row = page.slice(page.indexOf("Recently viewed"));
    expect(row.indexOf("Seen second")).toBeLessThan(row.indexOf("Seen first"));
    expect(await home(one.id, "/?category=Beach")).not.toContain("Recently viewed");
  });

  test("a changed cookie does no harm", async () => {
    for (const cookie of ["", "f".repeat(24), "%27.<script>.{$ne:1}"]) {
      expect(await home(cookie)).not.toContain("Recently viewed");
    }
  });
});
