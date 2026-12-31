import type { Page } from "@playwright/test";

import { db } from "../support/db";
import { razorpay } from "../support/booking";
import { createPerson, createPlace, createReview, createStay, day } from "../support/data";
import { button, dialog, expect, link, logIn, message, pickDays, test } from "./fixtures";

const setUp = async (data: Parameters<typeof createPlace>[1] = {}) => {
  const [host, guest] = await Promise.all([
    createPerson({ name: "Hema Host" }),
    createPerson({ name: "Gita Guest" }),
  ]);
  return { host, guest, place: await createPlace(host, { title: "River house", ...data }) };
};

const chooseStay = (page: Page, first = 2, last = 5) =>
  pickDays(page.locator(".rdrCalendarWrapper").first(), first, last);

const payment = (page: Page) => page.getByTestId("payment");

test("from choosing dates to the booked trip", async ({ page, context }) => {
  const { guest, place } = await setUp({
    cleaningFee: 500,
    fees: [{ name: "Breakfast", amount: 100, perNight: true }],
  });
  await logIn(context, guest);
  await page.goto(`/listing/${place.id}`);
  await expect(button(page, "Check availability").first()).toBeVisible();
  await chooseStay(page);
  await expect(page.getByText("for 3 nights").first()).toBeVisible();
  for (const text of ["Cleaning fee", "Breakfast", "₹3,800"]) {
    await expect(page.getByText(text).first()).toBeVisible();
  }
  await button(page, "Reserve").first().click();
  await expect(payment(page)).toContainText("3800");
  await button(page, "Pay now").click();
  await page.waitForURL("/trips");
  await expect(message(page, "Your stay is booked")).toBeVisible();

  await link(page, "Trip details").click();
  await expect(page.getByRole("heading", { name: "Getting there" })).toBeVisible();
  await expect(page.getByText("₹3,800")).toBeVisible();

  // The stay that was saved is the one that was chosen, seen from the guest's side
  const [stay] = await db.reservation.findMany({ where: { listingId: place.id } });
  const shown = stay.startDate.toLocaleDateString("en-GB", {
    weekday: "short", day: "numeric", month: "short", year: "numeric",
    timeZone: "Asia/Kolkata",
  });
  await expect(page.getByText(shown.replace("Sept", "Sep"))).toBeVisible();
});

test("logging in is needed to reserve, and the dates are kept", async ({ page }) => {
  const { guest, place } = await setUp();
  await page.goto(`/listing/${place.id}`);
  await chooseStay(page);
  await button(page, "Reserve").first().click();
  await expect(dialog(page)).toContainText("Welcome back");
  await page.keyboard.press("Escape");
  await logIn(page.context(), guest);
  await expect(page.getByText("for 3 nights").first()).toBeVisible();
});

test("closing the payment window and trying again uses the same order", async ({ page, context }) => {
  const { guest, place } = await setUp();
  await logIn(context, guest);
  await page.goto(`/listing/${place.id}`);
  await chooseStay(page);
  await button(page, "Reserve").first().click();
  const first = await payment(page).textContent();
  await button(page, "Close payment").click();
  await button(page, "Reserve").first().click();
  await expect(payment(page)).toHaveText(first!);
  await button(page, "Fail payment").click();
  await expect(message(page, "Your bank said no")).toBeVisible();
  expect(await razorpay.ordersOf(place.id)).toHaveLength(1);

  // Other dates are another order
  await button(page, "Clear dates").click();
  await chooseStay(page, 8, 9);
  await button(page, "Reserve").first().click();
  await expect(payment(page)).not.toHaveText(first!);
  expect(await razorpay.ordersOf(place.id)).toHaveLength(2);
});

test("days that were just taken are explained", async ({ page, context }) => {
  const { guest, place } = await setUp();
  await logIn(context, guest);
  await page.goto(`/listing/${place.id}`);
  await chooseStay(page);
  // The host closes everything in the meantime
  await db.blockedDate.create({
    data: { listingId: place.id, startDate: day(0), endDate: day(120) },
  });
  await button(page, "Reserve").first().click();
  await expect(message(page, /not available|booked|taken/i)).toBeVisible();
  await expect(payment(page)).toHaveCount(0);
});

test("leaving on the day a guest from New Zealand arrives", async ({ page, context }) => {
  const { guest, place } = await setUp();
  // The 10th of the last month the calendar shows after turning a page
  const now = new Date();
  const arrival = (date: number) =>
    new Date(Date.UTC(now.getFullYear(), now.getMonth() + 2, date, -13));
  await createStay(guest, place, 0, 1, { startDate: arrival(10), endDate: arrival(12) });
  await logIn(context, guest);
  await page.goto(`/listing/${place.id}`);
  await chooseStay(page, 6, 9); // From the 7th to the 10th
  await expect(page.getByText("for 3 nights").first()).toBeVisible();
  await button(page, "Reserve").first().click();
  await expect(payment(page)).toBeVisible();
});

test("booked days can't be chosen", async ({ page }) => {
  const { guest, place } = await setUp();
  await createStay(guest, place, 0, 200);
  await page.goto(`/listing/${place.id}`);
  const calendar = page.locator(".rdrCalendarWrapper").first();
  await calendar.locator(".rdrNextButton").click();
  await expect(calendar.locator(".rdrDayDisabled:not(.rdrDayPassive)").first()).toBeVisible();
  await expect(
    calendar.locator(".rdrMonth").last().locator(".rdrDay:not(.rdrDayPassive):not(.rdrDayDisabled)")
  ).toHaveCount(0);
});

test("the trip: receipt, payment details, calendar file and cancelling", async ({ page, context }) => {
  const { guest, place } = await setUp({ pin: [21.6, 87.5] });
  const stay = await createStay(guest, place, 40, 43);
  await logIn(context, guest);
  await page.goto(`/trips/${stay.id}`);
  await expect(page.locator(".leaflet-marker-icon")).toHaveCount(1);
  await expect(link(page, "Open in Google Maps")).toHaveAttribute("href", /21\.6,87\.5/);

  const download = page.waitForEvent("download");
  await link(page, "Add to calendar").click();
  expect((await download).suggestedFilename()).toBe("trip.ics");

  await button(page, "Payment details").click();
  await expect(dialog(page)).toContainText(stay.payment.paymentId);
  await button(dialog(page), "Close").first().click();
  await expect(dialog(page)).toHaveCount(0);

  await link(page, "Receipt").click();
  await expect(page.getByText("Gita Guest")).toBeVisible();
  await expect(page.getByText(stay.payment.paymentId)).toBeVisible();
  await page.goBack();

  await button(page, "Cancel reservation").click();
  await button(dialog(page), "Keep it").click();
  await expect(dialog(page)).toHaveCount(0);
  await button(page, "Cancel reservation").click();
  await button(dialog(page), "Cancel reservation").click();
  await expect(message(page, "₹3,000 is being refunded")).toBeVisible();
  await page.waitForURL("/trips");
  await expect(link(page, "Trip details")).toHaveCount(0);
  expect(await razorpay.refundsOf(stay.payment.paymentId)).toBe(1);
});

test("a guest writes a review and the host replies", async ({ pageOf }) => {
  const { host, guest, place } = await setUp();
  await createStay(guest, place, -5, -3);
  const guestPage = await pageOf(guest);
  await guestPage.goto("/trips");
  await button(guestPage, "Write a review").click();
  await button(dialog(guestPage), "Post review").click();
  await expect(message(guestPage, /rating|star/i)).toBeVisible();
  // The radio buttons are hidden behind the stars
  await dialog(guestPage).getByRole("radio", { name: "4 stars" }).first().check({ force: true });
  await guestPage.getByLabel("Your review").fill("Woke up to birds.");
  await button(dialog(guestPage), "Post review").click();
  await expect(message(guestPage, "Thanks for your review")).toBeVisible();
  await expect(button(guestPage, "Edit your review")).toBeVisible();

  const hostPage = await pageOf(host);
  await hostPage.goto(`/listing/${place.id}`);
  await expect(hostPage.getByText("Woke up to birds.")).toBeVisible();
  await button(hostPage, "Reply").click();
  await hostPage.getByLabel("Your reply").fill("Come again!");
  await button(hostPage, "Save reply").click();
  await expect(hostPage.getByText("Come again!")).toBeVisible();

  await guestPage.goto(`/listing/${place.id}`);
  await expect(guestPage.getByText("Come again!")).toBeVisible();
  await expect(button(guestPage, "Edit reply")).toHaveCount(0);
});

test("the host cancels a reservation and the guest is refunded", async ({ page, context }) => {
  const { host, guest, place } = await setUp();
  const stay = await createStay(guest, place, 1, 3);
  await createReview(await createStay(guest, place, -9, -7), 5);
  await logIn(context, host);
  await page.goto("/reservation");
  await button(page, "Cancel reservation").click();
  await button(dialog(page), "Cancel reservation").click();
  await expect(message(page, "is being refunded")).toBeVisible();
  // Past stays can't be cancelled
  await expect(button(page, "Cancel reservation")).toHaveCount(0);
  expect(await razorpay.refundsOf(stay.payment.paymentId)).toBe(1);
});
