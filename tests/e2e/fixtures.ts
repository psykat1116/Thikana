import { BrowserContext, Locator, Page, test as base } from "@playwright/test";

import { PHOTO, type Person } from "../support/data";
import { COOKIE, loginToken } from "../support/client";
import { RAZORPAY, SITE } from "../support/config";

export { expect } from "@playwright/test";

const PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64"
);

// Razorpay's payment window, with a button for everything a guest can do in it
const PAYMENT_WINDOW = `
  window.Razorpay = class {
    constructor(options) { this.options = options; }
    on(event, listener) { this.onFailed = listener; }
    open() {
      const box = document.createElement("div");
      box.style = "position:fixed;top:0;left:0;z-index:999;background:white";
      const add = (label, action) => {
        const button = document.createElement("button");
        button.textContent = label;
        button.onclick = () => { box.remove(); action(); };
        box.append(button);
      };
      const { order_id, amount, handler, modal } = this.options;
      box.append(order_id + " " + amount / 100);
      box.dataset.testid = "payment";
      add("Pay now", async () =>
        handler(await (await fetch("${RAZORPAY}/_pay/" + order_id)).json()));
      add("Close payment", () => modal.ondismiss());
      add("Fail payment", () =>
        this.onFailed({ error: { description: "Your bank said no" } }));
      document.body.append(box);
    }
  };`;

// Cloudinary's upload window: opening it uploads one photo
const UPLOAD_WINDOW = `
  window.cloudinary = {
    createUploadWidget: (options, done) => ({
      open: () => done(null, { event: "success", info: { secure_url: "${PHOTO}" } }),
      destroy: async () => {}, close() {}, hide() {}, update() {},
    }),
  };`;

// The tests never use the internet
const stayOffline = async (context: BrowserContext) => {
  await context.route(
    (url) => ![SITE, RAZORPAY].includes(url.origin) || url.pathname === "/_next/image",
    (route) => {
      const { hostname } = new URL(route.request().url());
      const script = { contentType: "text/javascript" };
      if (hostname === "checkout.razorpay.com") {
        return route.fulfill({ ...script, body: PAYMENT_WINDOW });
      }
      if (hostname === "upload-widget.cloudinary.com") {
        return route.fulfill({ ...script, body: UPLOAD_WINDOW });
      }
      if (route.request().resourceType() === "image") {
        return route.fulfill({ contentType: "image/png", body: PIXEL });
      }
      return route.fulfill({ body: "" });
    }
  );
};

const watch = (page: Page, problems: string[]) => {
  page.on("pageerror", (error) => problems.push(String(error)));
  page.on("console", (message) => {
    // Refused requests are part of some tests, and Chrome lists each of them
    if (message.type() === "error" && !message.text().startsWith("Failed to load resource")) {
      problems.push(message.text());
    }
  });
};

export const logIn = async (context: BrowserContext, person: Person) =>
  context.addCookies([
    { name: COOKIE, value: await loginToken(person), url: SITE, httpOnly: true },
  ]);

interface Fixtures {
  // A page in a browser of its own, logged in as this person
  pageOf: (person?: Person) => Promise<Page>;
  problems: string[];
}

export const test = base.extend<Fixtures>({
  // Any error in the browser's console fails the test
  problems: [
    async ({}, run) => {
      const problems: string[] = [];
      await run(problems);
      if (problems.length) {
        throw new Error(`Errors in the browser:\n${problems.join("\n")}`);
      }
    },
    { auto: true },
  ],
  context: async ({ context }, run) => {
    await stayOffline(context);
    await run(context);
  },
  page: async ({ page, problems }, run) => {
    watch(page, problems);
    await run(page);
  },
  pageOf: async ({ browser, contextOptions, problems, viewport, userAgent, isMobile, hasTouch }, run) => {
    const contexts: BrowserContext[] = [];
    await run(async (person) => {
      const context = await browser.newContext({
        ...contextOptions,
        baseURL: SITE,
        locale: "en-IN",
        timezoneId: "Asia/Kolkata",
        viewport,
        userAgent,
        isMobile,
        hasTouch,
      });
      contexts.push(context);
      await stayOffline(context);
      if (person) await logIn(context, person);
      const page = await context.newPage();
      watch(page, problems);
      return page;
    });
    for (const context of contexts) await context.close();
  },
});

export const button = (within: Page | Locator, name: string | RegExp) =>
  within.getByRole("button", { name, exact: true });

export const link = (within: Page | Locator, name: string | RegExp) =>
  within.getByRole("link", { name, exact: true });

// Open windows, such as the login form
export const dialog = (page: Page) => page.getByRole("dialog");

// The short messages that pop up
export const message = (page: Page, text: string | RegExp) =>
  page.getByRole("status").filter({ hasText: text }).first();

// Free days in the last month a calendar shows, after turning one page
const freeDays = (calendar: Locator) =>
  calendar
    .locator(".rdrMonth")
    .last()
    .locator(".rdrDay:not(.rdrDayPassive):not(.rdrDayDisabled)");

export const pickDays = async (calendar: Locator, first: number, last: number) => {
  await calendar.locator(".rdrNextButton").click();
  await freeDays(calendar).nth(first).click();
  await freeDays(calendar).nth(last).click();
};

export const pickCountry = async (within: Page | Locator, name: string) => {
  const input = within.getByRole("combobox", { name: "Country" });
  await input.fill(name);
  await input.press("Enter");
};
