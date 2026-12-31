import { createPerson, createPlace, PHOTO } from "../support/data";
import { button, dialog, expect, link, logIn, message, pickDays, test } from "./fixtures";

const photo = (name: string) => PHOTO.replace("sample", name);

test("searching by country, dates and guests", async ({ page }) => {
  const host = await createPerson();
  await createPlace(host, { title: "Small hut", locationValue: "NO", guestCount: 1 });
  await createPlace(host, { title: "Big cabin", locationValue: "NO", guestCount: 6 });
  await page.goto("/");
  const search = page.getByRole("search");
  // At the top of the home page the bar is open; elsewhere it is a small pill
  if (!(await search.isVisible())) await button(page, /Anywhere/).click();
  await search.getByPlaceholder("Search destinations").click();
  await page.keyboard.type("Norw");
  await page.keyboard.press("Enter");
  await pickDays(search.locator(".rdrCalendarWrapper"), 3, 6);
  await button(search, /^Who/).click();
  await button(search, "More guests").click();
  await button(search, "More guests").click();
  await button(search, "Search").click();

  await page.waitForURL(/locationValue=NO/);
  expect(page.url()).toMatch(/guestCount=2/);
  expect(page.url()).toMatch(/startDate=.+endDate=|endDate=.+startDate=/);
  await expect(page.getByRole("heading", { name: "1 place to stay" })).toBeVisible();
  await expect(page.getByText("Big cabin")).toBeVisible();
});

test("filters and categories", async ({ page }) => {
  const host = await createPerson();
  const make = (title: string, price: number, category: string) =>
    createPlace(host, { title, price, category, locationValue: "SE" });
  await make("Cheap one", 100, "Lake");
  await make("Middle one", 500, "Lake");
  await make("Dear one", 900, "Beach");
  await page.goto("/?locationValue=SE");
  await button(page, "Filters").click();
  // The wrong way round is understood
  await dialog(page).getByRole("textbox").first().fill("1000");
  await dialog(page).getByRole("textbox").last().fill("400");
  await dialog(page).getByRole("radio", { name: /low/i }).first().check();
  await button(dialog(page), "Show places").click();
  await expect(page.getByRole("heading", { name: "2 places to stay" })).toBeVisible();
  await expect(button(page, "Filters, 2 active")).toBeVisible();
  const cards = page.locator("main").getByText(/ one$/);
  await expect(cards).toHaveText(["Middle one", "Dear one"]);

  await page.getByRole("navigation", { name: "Categories" }).getByText("Beach").click();
  await expect(page.getByRole("heading", { name: "1 place to stay" })).toBeVisible();
  await expect(page.getByText("Dear one")).toBeVisible();
});

test("the map", async ({ page }) => {
  const host = await createPerson();
  for (const [title, price] of [["North", 1111], ["South", 2222]] as const) {
    await createPlace(host, { title, price, locationValue: "FI", pin: [60 + price / 1000, 25] });
  }
  await page.goto("/?locationValue=FI");
  await link(page, "Show map").click();
  const tags = page.locator(".leaflet-marker-icon");
  await expect(tags).toHaveCount(2);
  await tags.getByText("₹1,111").click();
  await expect(page.locator(".leaflet-container").locator("..").getByText("North")).toBeVisible();
  await link(page, "Show list").click();
  await expect(page.locator(".leaflet-container")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "2 places to stay" })).toBeVisible();
});

test("photos open large and follow the keyboard", async ({ page }) => {
  const place = await createPlace(await createPerson(), {
    title: "River house",
    images: ["a", "b", "c"].map(photo),
  });
  await page.goto(`/listing/${place.id}`);
  await button(page, "Open photo 2 of 3").first().click();
  const viewer = page.getByRole("dialog", { name: "Photos of River house" });
  await expect(viewer).toContainText("2 / 3");
  await page.keyboard.press("ArrowRight");
  await expect(viewer).toContainText("3 / 3");
  await page.keyboard.press("ArrowRight");
  await expect(viewer).toContainText("3 / 3");
  await button(viewer, "Previous photo").click();
  await expect(viewer).toContainText("2 / 3");
  await page.keyboard.press("Escape");
  await expect(viewer).toHaveCount(0);
});

test("sharing a place", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const copied = () => page.evaluate(() => navigator.clipboard.readText());
  const place = await createPlace(await createPerson(), { title: 'The "blue" house' });
  await page.goto(`/listing/${place.id}`);
  await button(page, "Share").first().click();
  await button(dialog(page), "Copy link").click();
  await expect(button(dialog(page), "Link copied")).toBeVisible();
  expect(await copied()).toContain(`/listing/${place.id}`);
  await expect(link(dialog(page), "WhatsApp")).toHaveAttribute(
    "href",
    new RegExp(`${place.id}`)
  );
  await button(dialog(page), "Embed").click();
  await expect(
    dialog(page).frameLocator("iframe").getByText('The "blue" house')
  ).toBeVisible();
  await button(dialog(page), "Copy code").click();
  expect(await copied()).toContain('title="The &quot;blue&quot; house"');
});

test("recently viewed places are on the home page", async ({ page }) => {
  const host = await createPerson();
  const first = await createPlace(host, { title: "Seen first" });
  const second = await createPlace(host, { title: "Seen second" });
  for (const { id, title } of [first, second]) {
    await page.goto(`/listing/${id}`);
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    await expect
      .poll(async () => (await page.context().cookies()).map(({ value }) => value).join())
      .toContain(id);
  }
  await page.goto("/");
  const row = page.locator("section", {
    has: page.getByRole("heading", { name: "Recently viewed" }),
  });
  await expect(row.getByText(/^Seen /)).toHaveText(["Seen second", "Seen first"]);
});

test("hearts and wishlists", async ({ page, context, pageOf }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const [host, guest] = await Promise.all([
    createPerson(),
    createPerson({ name: "Gita Guest" }),
  ]);
  const place = await createPlace(host, { title: "River house" });

  // Logged out, the heart asks to log in
  await page.goto(`/listing/${place.id}`);
  await button(page, "Save to wishlist").first().click();
  await expect(dialog(page)).toContainText("Welcome back");

  await logIn(context, guest);
  await page.goto(`/listing/${place.id}`);
  await button(page, "Save to wishlist").first().click();
  await expect(button(page, "Remove from wishlist").first()).toBeVisible();
  await expect(message(page, "Saved to wishlist")).toBeVisible();

  await page.goto("/favourites");
  await button(page, "New list").click();
  await page.locator("#list-name").fill("Summer");
  await button(dialog(page), "Create").click();
  await button(page, "Add to a list").click();
  await dialog(page).getByLabel("Summer").check();
  await button(dialog(page), "Done").click();
  await expect(message(page, "Lists updated")).toBeVisible();
  await page.getByRole("link", { name: /Summer/ }).click();
  await expect(page.getByText("River house")).toBeVisible();

  await button(page, "Share").click();
  await expect(button(page, "Stop sharing")).toBeVisible();
  const shared = await page.evaluate(() => navigator.clipboard.readText());
  const friend = await pageOf();
  await friend.goto(shared);
  await expect(friend.getByText("A wishlist by Gita")).toBeVisible();
  await expect(friend.getByText("River house")).toBeVisible();
  await button(page, "Stop sharing").click();
  await expect(button(page, "Share")).toBeVisible();
  await friend.reload();
  await expect(friend.getByText("River house")).toHaveCount(0);

  await button(page, "Rename").click();
  await page.locator("#list-name").fill("Winter");
  await button(dialog(page), "Save").click();
  await expect(page.getByRole("heading", { name: "Winter" })).toBeVisible();
  await button(page, "Delete").click();
  await button(dialog(page), "Delete").click();
  await page.waitForURL("/favourites");
  await expect(page.getByText("Winter")).toHaveCount(0);
  await expect(page.getByText("River house")).toBeVisible();
});

test("messages appear at the bottom and can be closed", async ({ page }) => {
  await page.goto("/?error=OAuthCallback");
  const text = message(page, "We couldn't log you in");
  await expect(text).toBeVisible();
  const box = await text.boundingBox();
  expect(box!.x).toBeLessThan(200);
  expect(box!.y).toBeGreaterThan(700); // The window is 900 high
  await button(page, "Dismiss").click();
  await expect(text).toHaveCount(0);
});

test("pages that don't exist lead back", async ({ page }) => {
  await page.goto("/nothing-here");
  await expect(page.getByRole("link", { name: /home/i }).first()).toBeVisible();
});
