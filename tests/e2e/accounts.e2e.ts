import { randomUUID } from "crypto";

import { createPerson, createPlace } from "../support/data";
import { button, dialog, expect, logIn, message, test } from "./fixtures";

test("sign up, log in and log out", async ({ page }) => {
  const email = `${randomUUID()}@example.com`;
  await page.goto("/");
  await button(page, "Menu").click();
  await button(page, "Sign up").click();
  await button(dialog(page), "Continue").click();
  await expect(dialog(page)).toContainText("Email is required");

  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Name").fill("Asha");
  await page.getByLabel("Password").fill("secret12");
  await button(dialog(page), "Continue").click();
  await expect(message(page, "Account created. Please log in.")).toBeVisible();

  // The login window opens by itself
  await expect(dialog(page)).toContainText("Welcome back");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("wrong");
  await button(dialog(page), "Continue").click();
  await expect(message(page, "Invalid credentials")).toBeVisible();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("secret12");
  await button(dialog(page), "Continue").click();
  await expect(message(page, "Logged in")).toBeVisible();
  await expect(dialog(page)).toHaveCount(0);

  await button(page, "Menu").click();
  // Logging out loads the page again
  const reloaded = page.waitForEvent("load");
  await button(page, "Log out").click();
  await reloaded;
  await expect(button(page, "Your trips")).toHaveCount(0);
  // A click is lost while the new page is still starting
  await expect(async () => {
    await button(page, "Menu").click();
    await expect(button(page, "Sign up")).toBeVisible({ timeout: 1000 });
  }).toPass();
});

test("signing up with a used email explains the problem", async ({ page }) => {
  const { email } = await createPerson();
  await page.goto("/");
  await button(page, "Menu").click();
  await button(page, "Sign up").click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Name").fill("Asha");
  await page.getByLabel("Password").fill("secret12");
  await button(dialog(page), "Continue").click();
  await expect(message(page, "User already exists")).toBeVisible();
});

test("a failed Google login is explained", async ({ page }) => {
  await page.goto("/?error=OAuthAccountNotLinked");
  await expect(message(page, "This email already has an account")).toBeVisible();
  await expect(dialog(page)).toContainText("Welcome back");
});

test("windows close with Escape and keep the keyboard inside", async ({ page }) => {
  await page.goto("/");
  await button(page, "Menu").click();
  await button(page, "Log in").last().click();
  for (let presses = 0; presses < 12; presses++) {
    await page.keyboard.press("Tab");
    expect(
      await dialog(page).evaluate((box) => box.contains(document.activeElement))
    ).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toHaveCount(0);
});

test("editing your profile", async ({ page, context }) => {
  const host = await createPerson({ name: "Asha" });
  const place = await createPlace(host);
  await logIn(context, host);
  await page.goto("/profile");
  await expect(button(page, "Save changes")).toBeDisabled();
  await page.getByLabel("Name", { exact: true }).fill("Asha Roy");
  await button(page, "Bengali").click();
  await button(page, "Save changes").click();
  await expect(message(page, /saved|updated/i)).toBeVisible();
  await page.goto(`/listing/${place.id}`);
  await expect(page.getByText("Speaks Bengali")).toBeVisible();
});

test("inviting a co-host, who accepts", async ({ pageOf }) => {
  const [host, helper] = await Promise.all([
    createPerson({ name: "Hema" }),
    createPerson({ name: "Kiran" }),
  ]);
  const place = await createPlace(host);
  const hostPage = await pageOf(host);
  await hostPage.goto("/profile");
  await hostPage.getByLabel("Invite a co-host").fill(helper.email);
  await button(hostPage, "Invite").click();
  await expect(hostPage.getByText("Waiting for an answer")).toBeVisible();

  const helperPage = await pageOf(helper);
  await helperPage.goto("/profile");
  await button(helperPage, "Accept").click();
  await expect(helperPage.getByText("You are their co-host")).toBeVisible();

  await helperPage.goto(`/listing/${place.id}`);
  await expect(helperPage.getByText("Kiran", { exact: true })).toBeVisible();
});
