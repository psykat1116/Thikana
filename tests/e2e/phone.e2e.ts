import { createPerson, createPlace, createReview, createStay, PHOTO } from "../support/data";
import { button, dialog, expect, logIn, pickCountry, pickDays, test } from "./fixtures";

test("no page is wider than the screen", async ({ page, context }) => {
  const long = "Averyverylongnamewithoutanyspaces".repeat(3);
  const person = await createPerson({ name: long.slice(0, 60), about: long });
  const place = await createPlace(person, {
    title: long,
    description: long,
    city: long.slice(0, 60),
    images: ["a", "b", "c"].map((name) => PHOTO.replace("sample", name)),
    price: 9999999,
    pin: [21.6, 87.5],
    amenities: ["Wifi"],
    fees: [{ name: "Averyverylongfeename", amount: 100000, perNight: true }],
  });
  const guest = await createPerson({ name: long.slice(0, 60) });
  const trip = await createStay(guest, place, 10, 12);
  await createReview(await createStay(guest, place, -10, -8), 5, { comment: long, reply: long });

  const visit = async (paths: string[]) => {
    for (const path of paths) {
      await page.goto(path);
      const extra = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect([path, extra]).toEqual([path, 0]);
    }
  };
  await visit(["/", "/?view=map", "/?minPrice=9999999", `/listing/${place.id}`]);
  await logIn(context, person);
  await visit([
    "/properties",
    `/properties/${place.id}`,
    `/properties/${place.id}/calendar`,
    "/reservation",
    "/dashboard",
    "/profile",
    "/account",
    "/favourites",
  ]);
  await logIn(context, guest);
  await visit(["/trips", `/trips/${trip.id}`, `/trips/${trip.id}/receipt`]);
});

test("searching in the sheet", async ({ page }) => {
  await createPlace(await createPerson(), {
    title: "Fjord hut",
    locationValue: "DK",
    guestCount: 3,
  });
  await page.goto("/");
  await button(page, "Start your search").click();
  const sheet = dialog(page);
  await pickCountry(sheet, "Denmark");
  await pickDays(sheet.locator(".rdrCalendarWrapper"), 3, 6);
  await button(sheet, "More guests").click();
  await button(sheet, "Search").click();
  await page.waitForURL(/locationValue=DK/);
  await expect(page.getByText("Fjord hut")).toBeVisible();
  await expect(button(page, /Denmark · .+ · 1 guest/)).toBeVisible();
});

test("booking from the bar at the bottom", async ({ page, context }) => {
  const [host, guest] = await Promise.all([createPerson(), createPerson()]);
  const place = await createPlace(host);
  await logIn(context, guest);
  await page.goto(`/listing/${place.id}`);
  await button(page, "Check availability").last().click();
  await pickDays(page.locator(".rdrCalendarWrapper").last(), 3, 5);
  await button(page, "Reserve").last().click();
  await button(page, "Pay now").click();
  await page.waitForURL("/trips");
  await expect(page.getByRole("link", { name: "Trip details" })).toBeVisible();
});
