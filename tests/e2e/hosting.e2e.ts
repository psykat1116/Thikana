import { db } from "../support/db";
import { createPerson, createPlace, createStay } from "../support/data";
import {
  button, dialog, expect, link, logIn, message, pickCountry, pickDays, test,
} from "./fixtures";

test("creating a place, step by step", async ({ page, context }) => {
  const host = await createPerson();
  await logIn(context, host);
  await page.goto("/");
  await button(page, "Become a host").first().click();
  const form = dialog(page);
  const next = () => button(form, "Next").click();

  await next();
  await expect(message(page, "Pick a category first")).toBeVisible();
  await form.getByText("Beach", { exact: true }).click();
  await next();
  await next();
  await expect(message(page, "Pick a country first")).toBeVisible();
  await pickCountry(form, "India");
  await form.getByLabel("City or area (optional)").fill("Digha");
  await next();

  await button(form, "More guests").click();
  await button(form, "More beds").click();
  await next();
  await button(form, "Wifi").click();
  await next();
  await next();
  await expect(message(page, "Add at least one photo")).toBeVisible();
  await button(form, /Add photos/).click();
  await expect(form.getByAltText("Cover photo")).toBeVisible();
  await next();

  await form.getByLabel("Title").fill("River house");
  await form.getByLabel("Description").fill("Quiet, near the water.");
  await next();
  await next();
  await button(form, "Create").click();
  await expect(form).toContainText("Price per night is required");
  await form.locator("#price").fill("2000");
  await form.locator("#weekendPrice").fill("2500");
  await button(form, "Add a fee").click();
  await form.locator('[id="fees.0.name"]').fill("Parking");
  await form.locator('[id="fees.0.amount"]').fill("80");
  await button(form, "Create").click();
  await expect(message(page, "Listing created")).toBeVisible();

  const [place] = await db.listing.findMany({ where: { userId: host.id } });
  expect(place).toMatchObject({
    title: "River house", category: "Beach", locationValue: "IN", city: "Digha",
    guestCount: 2, beds: 2, amenities: ["Wifi"], price: 2000, weekendPrice: 2500,
    fees: [{ name: "Parking", amount: 80, perNight: false }],
  });
  await page.goto(`/listing/${place.id}`);
  await expect(page.getByText("₹2,500 on Friday and Saturday nights")).toBeVisible();
});

test("editing a place", async ({ page, context }) => {
  const host = await createPerson();
  const place = await createPlace(host);
  await logIn(context, host);
  await page.goto("/properties");
  await link(page, "Edit").click();
  await page.waitForURL(`/properties/${place.id}`);
  await page.getByLabel("Title").fill("New title");

  await button(page, "Add a fee").click();
  await button(page, "Save changes").click();
  await expect(page.getByText("Name is required")).toBeVisible();
  await page.locator('[id="fees.0.name"]').fill("Breakfast");
  await page.locator('[id="fees.0.amount"]').fill("150");
  await page.getByLabel("How often").selectOption("true");
  await button(page, "Add a fee").click();
  await button(page, "Remove fee 2").click();
  await button(page, "Add a discount").click();
  await page.locator('[id="discounts.0.nights"]').fill("3");
  await page.locator('[id="discounts.0.percent"]').fill("15");
  await button(page, "Save changes").click();
  await page.waitForURL("/properties");

  const after = await db.listing.findUnique({ where: { id: place.id } });
  expect(after).toMatchObject({
    title: "New title",
    fees: [{ name: "Breakfast", amount: 150, perNight: true }],
    discounts: [{ nights: 3, percent: 15 }],
  });
  await page.goto(`/listing/${place.id}`);
  await expect(page.getByText("15% off from 3 nights")).toBeVisible();
});

test("closing days and opening them again", async ({ page, context }) => {
  const host = await createPerson();
  const place = await createPlace(host);
  await logIn(context, host);
  await page.goto("/properties");
  await link(page, "Calendar").click();
  await expect(page.getByText("No closed days yet.")).toBeVisible();
  await pickDays(page.locator(".rdrCalendarWrapper"), 4, 6);
  const chosen = await page.getByText(/^Close \d/).textContent();
  await button(page, "Close these days").click();
  await expect(message(page, "Days closed")).toBeVisible();
  // The same days as chosen, also after the server made the page
  await page.reload();
  await expect(page.getByText(chosen!.replace("Close ", ""), { exact: true })).toBeVisible();
  const [block] = await db.blockedDate.findMany({ where: { listingId: place.id } });
  expect(block.endDate.getTime() - block.startDate.getTime()).toBe(3 * 24 * 60 * 60 * 1000);

  await button(page, "Open again").click();
  await expect(page.getByText("No closed days yet.")).toBeVisible();
});

test("the dashboard: chart, table and upcoming guests", async ({ page, context }) => {
  const [host, guest] = await Promise.all([
    createPerson(),
    createPerson({ name: "Gita Guest" }),
  ]);
  const place = await createPlace(host);
  await createStay(guest, place, -20, -18, { totalPrice: 4200 });
  await createStay(guest, place, 10, 12);
  await logIn(context, host);
  await page.goto("/dashboard");
  await expect(page.getByText("Gita Guest")).toBeVisible();
  await page.getByRole("button", { name: /₹4,200/ }).focus();
  await button(page, "Show table").click();
  const table = page.getByRole("table").first();
  await expect(table.getByRole("row")).toHaveCount(13); // 12 months and the titles
  await expect(table).toContainText("₹4,200");
});

test("deleting a place, unless guests are coming", async ({ page, context }) => {
  const [host, guest] = await Promise.all([createPerson(), createPerson()]);
  const place = await createPlace(host, { title: "River house" });
  const stay = await createStay(guest, place, 10, 12);
  await logIn(context, host);
  await page.goto("/properties");
  await button(page, "Delete listing").click();
  await expect(dialog(page)).toContainText("Delete “River house”?");
  await button(dialog(page), "Keep it").click();
  await expect(dialog(page)).toHaveCount(0);
  expect(await db.listing.count({ where: { id: place.id } })).toBe(1);

  await button(page, "Delete listing").click();
  await button(dialog(page), "Delete listing").click();
  await expect(message(page, "Cancel this listing's upcoming reservations first")).toBeVisible();
  await db.reservation.delete({ where: { id: stay.id } });
  await button(dialog(page), "Delete listing").click();
  await expect(message(page, "Listing deleted")).toBeVisible();
  await expect(page.getByText("River house")).toHaveCount(0);
});
