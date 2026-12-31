import { describe, expect, test } from "bun:test";
import { randomUUID } from "crypto";

import { db } from "../support/db";
import { SITE } from "../support/config";
import { COOKIE, visitor } from "../support/client";
import { createPerson, createPlace, PHOTO } from "../support/data";

const newEmail = () => `${randomUUID()}@example.com`;
const signUp = (body: unknown) => visitor.post("/api/register", body);

// Logs in the way the login window does, and returns the cookies
const logIn = async (email: string, password: string) => {
  const first = await fetch(`${SITE}/api/auth/csrf`);
  const { csrfToken } = await first.json();
  const response = await fetch(`${SITE}/api/auth/callback/credentials`, {
    method: "POST",
    redirect: "manual",
    headers: {
      cookie: first.headers.getSetCookie().map((c) => c.split(";")[0]).join("; "),
    },
    body: new URLSearchParams({ csrfToken, email, password, json: "true" }),
  });
  return response.headers.getSetCookie().find((c) => c.startsWith(`${COOKIE}=`));
};

describe("signing up", () => {
  test("creates an account that can log in", async () => {
    const email = newEmail();
    const reply = await signUp({ email, name: "Asha", password: "secret12" });
    expect(reply.status).toBe(200);
    expect(await logIn(email, "secret12")).toContain("HttpOnly");
  });

  test("never shows or stores the password", async () => {
    const email = newEmail();
    const { text } = await signUp({ email, name: "Asha", password: "secret12" });
    expect(text).not.toMatch(/secret12|hashedPassword|\$2[aby]\$/);
    const user = await db.user.findUnique({ where: { email } });
    expect(user!.hashedPassword).toMatch(/^\$2[aby]\$12\$/);
  });

  test("needs every field, as text", async () => {
    const full = { email: newEmail(), name: "Asha", password: "secret12" };
    for (const change of [
      { email: "" },
      { name: undefined },
      { password: "" },
      { email: { contains: "@" } },
      { name: ["a"] },
      { password: 12345678 },
    ]) {
      expect((await signUp({ ...full, ...change })).status).toBe(400);
    }
    expect((await visitor.post("/api/register", undefined, { raw: "{" })).status).toBe(400);
    expect(await db.user.count({ where: { email: full.email } })).toBe(0);
  });

  test("an email can be used once", async () => {
    const email = newEmail();
    const body = { email, name: "Asha", password: "secret12" };
    const replies = await Promise.all([signUp(body), signUp(body), signUp(body)]);
    expect(replies.map((r) => r.status).sort()).toEqual([200, 400, 400]);
    expect((await signUp(body)).body.error).toBe("User already exists");
  });
});

describe("logging in", () => {
  test("fails with a wrong password or an unknown email", async () => {
    const email = newEmail();
    await signUp({ email, name: "Asha", password: "secret12" });
    expect(await logIn(email, "wrong")).toBeUndefined();
    expect(await logIn(newEmail(), "secret12")).toBeUndefined();
  });

  test("a Google account has no password to guess", async () => {
    const { email } = await createPerson();
    expect(await logIn(email, "")).toBeUndefined();
    expect(await logIn(email, "null")).toBeUndefined();
  });

  test("a made-up cookie doesn't work", async () => {
    const reply = await visitor.patch("/api/profile", { name: "x" });
    expect(reply.status).toBe(401);
    const forged = await visitor.get("/api/payment/x", {
      headers: { cookie: `${COOKIE}=forged` },
    });
    expect(forged.status).toBe(401);
  });

  test("private pages send visitors to the home page", async () => {
    for (const path of [
      "/trips",
      "/trips/abc",
      "/reservation",
      "/properties",
      "/properties/abc",
      "/favourites",
      "/favourites/abc",
      "/dashboard",
      "/account",
      "/profile",
    ]) {
      const { status, headers } = await visitor.get(path);
      expect([path, status]).toEqual([path, 307]);
      expect(headers.get("location")).toContain(`callbackUrl=${encodeURIComponent(path)}`);
    }
  });

  test("the account page shows which logins are connected", async () => {
    const person = await createPerson({
      accounts: { create: { type: "oauth", provider: "github", providerAccountId: randomUUID() } },
    });
    const page = await person.site.read("/account");
    expect(page).toContain("Connect Google");
    expect(page).not.toContain("Connect GitHub");
  });
});

describe("the profile", () => {
  test("can be changed, and shows on the places of a host", async () => {
    const host = await createPerson();
    const place = await createPlace(host);
    const reply = await host.site.patch("/api/profile", {
      name: "Asha Roy",
      about: "I love cooking for guests",
      work: "Gardener",
      languages: ["Bengali", "Hindi"],
    });
    expect(reply.status).toBe(200);
    const page = await visitor.read(`/listing/${place.id}`);
    for (const text of ["Hosted by Asha Roy", "I love cooking for guests", "Gardener"]) {
      expect(page).toContain(text);
    }
  });

  test("refuses bad values and explains why", async () => {
    const { site } = await createPerson();
    const reply = await site.patch("/api/profile", { name: "A", languages: ["Klingon"] });
    expect(reply.status).toBe(400);
    expect(reply.body.error).toBe("One of the languages is not valid");
    expect((await site.patch("/api/profile")).status).toBe(400);
  });

  test("can't change the email, password or saved places", async () => {
    const person = await createPerson();
    await person.site.patch("/api/profile", {
      name: "A",
      email: newEmail(),
      hashedPassword: "x",
      favouriteIds: ["x"],
    });
    const after = await db.user.findUnique({ where: { id: person.id } });
    expect(after).toMatchObject({ email: person.email, hashedPassword: null, favouriteIds: [] });
  });

  test("only a photo from our uploads is accepted", async () => {
    const { site } = await createPerson();
    expect((await site.patch("/api/profile", { name: "A", image: PHOTO })).status).toBe(200);
    expect(
      (await site.patch("/api/profile", { name: "A", image: "https://evil.example/a.png" })).status
    ).toBe(400);
  });
});

describe("co-hosts", () => {
  const people = async () => {
    const [host, helper, stranger] = await Promise.all([
      createPerson({ name: "Hema Host" }),
      createPerson({ name: "Kiran Helper" }),
      createPerson(),
    ]);
    const place = await createPlace(host);
    return { host, helper, stranger, place, id: `${host.id}_${helper.id}` };
  };

  test("show up only after they accept", async () => {
    const { host, helper, place, id } = await people();
    expect((await host.site.post("/api/cohosts", { email: helper.email })).status).toBe(200);
    expect(await visitor.read(`/listing/${place.id}`)).not.toContain("Kiran");
    // The host only sees the email until then
    const profile = await host.site.get("/profile");
    expect(profile.text).toContain(helper.email);
    expect(profile.text).not.toContain("Kiran");

    expect((await helper.site.patch(`/api/cohosts/${id}`)).status).toBe(200);
    const listing = await visitor.get(`/listing/${place.id}`);
    expect(listing.text).toContain("Kiran");
    expect(listing.text).not.toContain(helper.email);

    expect((await helper.site.delete(`/api/cohosts/${id}`)).status).toBe(200);
    expect(await visitor.read(`/listing/${place.id}`)).not.toContain("Kiran");
  });

  test("only the invited person can accept", async () => {
    const { host, helper, stranger, id } = await people();
    await host.site.post("/api/cohosts", { email: helper.email });
    expect((await host.site.patch(`/api/cohosts/${id}`)).status).toBe(404);
    expect((await stranger.site.patch(`/api/cohosts/${id}`)).status).toBe(404);
    expect((await stranger.site.delete(`/api/cohosts/${id}`)).status).toBe(404);
    expect((await visitor.patch(`/api/cohosts/${id}`)).status).toBe(401);
    expect((await visitor.delete(`/api/cohosts/${id}`)).status).toBe(401);
  });

  test("can't be invited wrongly", async () => {
    const { host, helper } = await people();
    const invite = async (email?: unknown) =>
      (await host.site.post("/api/cohosts", { email })).status;
    expect(await invite()).toBe(400);
    expect(await invite({ contains: "@" })).toBe(400);
    expect(await invite(host.email)).toBe(400);
    expect(await invite(newEmail())).toBe(404);
    expect(await invite(helper.email)).toBe(200);
    expect(await invite(helper.email)).toBe(409);
    expect((await visitor.post("/api/cohosts", { email: helper.email })).status).toBe(401);
  });

  test("there can be five", async () => {
    const host = await createPerson();
    const helpers = await Promise.all(Array.from({ length: 6 }, () => createPerson()));
    const replies = [];
    for (const { email } of helpers) {
      replies.push((await host.site.post("/api/cohosts", { email })).status);
    }
    expect(replies).toEqual([200, 200, 200, 200, 200, 409]);
  });

  test("can't change the host's places", async () => {
    const { host, helper, place, id } = await people();
    await host.site.post("/api/cohosts", { email: helper.email });
    await helper.site.patch(`/api/cohosts/${id}`);
    expect((await helper.site.patch(`/api/listing/${place.id}`, place)).status).toBe(404);
  });
});
