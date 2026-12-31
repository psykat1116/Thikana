import { readFileSync } from "fs";
import { describe, expect, test } from "bun:test";

import { site } from "../../constant/site";
import { visitor } from "../support/client";
import { createPerson, createPlace } from "../support/data";

// What an app reads when someone shares a link in it
const APPS = ["WhatsApp/2.23", "facebookexternalhit/1.1", "Twitterbot/1.0", "TelegramBot (like TwitterBot)"];

const tagsOf = async (path: string, app = APPS[0]) => {
  const { text } = await visitor.get(path, { headers: { "user-agent": app } });
  // These apps only read the top of a page
  const head = text.slice(0, text.indexOf("</head>"));
  const tags: Record<string, string> = {};
  for (const [, name, content] of head.matchAll(
    /<meta (?:property|name)="([^"]+)" content="([^"]*)"/g
  )) {
    expect([path, name, name in tags]).toEqual([path, name, false]);
    tags[name] = content.replace(/&quot;/g, '"').replace(/&amp;/g, "&");
  }
  return tags;
};

describe("link previews", () => {
  test("the home page", async () => {
    for (const app of APPS) {
      expect(await tagsOf("/", app)).toMatchObject({
        "og:title": site.title,
        "og:description": site.description,
        "og:url": site.url,
        "og:site_name": "Thikana",
        "og:type": "website",
        "og:image": `${site.url}/OpenGraph.png`,
        "og:image:width": "1200",
        "og:image:height": "630",
        "og:image:alt": "Thikana",
        "twitter:card": "summary_large_image",
        "twitter:image": `${site.url}/OpenGraph.png`,
      });
    }
  });

  test("the picture exists and has the size we promise", async () => {
    const reply = await visitor.get("/OpenGraph.png");
    expect(reply.status).toBe(200);
    expect(reply.headers.get("content-type")).toBe("image/png");
    const png = readFileSync("public/OpenGraph.png");
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
    expect(png.length).toBeLessThan(300_000);
  });

  test("a place shows its own name, text and first photo", async () => {
    const photos = ["cover", "second"].map(
      (name) => `https://res.cloudinary.com/demo/image/upload/v1/${name}.png`
    );
    const place = await createPlace(await createPerson(), {
      title: 'The "blue" house',
      description: `Quiet.\n\n${"Near the water. ".repeat(40)}`,
      images: photos,
    });
    const cover =
      "https://res.cloudinary.com/demo/image/upload/c_fill,g_auto,w_1200,h_630,q_auto,f_jpg/v1/cover.png";
    for (const app of APPS) {
      const tags = await tagsOf(`/listing/${place.id}`, app);
      expect(tags).toMatchObject({
        "og:title": 'Thikana | The "blue" house',
        "og:url": `${site.url}/listing/${place.id}`,
        "og:image": cover,
        "og:image:width": "1200",
        "og:image:height": "630",
        "twitter:card": "summary_large_image",
        "twitter:image": cover,
      });
      expect(tags["og:description"]).toStartWith("Quiet. Near the water.");
      expect(tags["og:description"].length).toBeLessThanOrEqual(200);
    }
  });

  test("a shared wishlist shows its name, but not the owner's full name", async () => {
    const guest = await createPerson({ name: "Gita Guest" });
    const place = await createPlace(await createPerson());
    const { body } = await guest.site.post("/api/wishlists", { name: "Summer" });
    const path = `/api/wishlists/${body.id}`;
    const { shareId } = (await guest.site.patch(path, { shared: true })).body;
    const url = `/wishlists/${shareId}`;
    expect(await tagsOf(url)).toMatchObject({
      "og:title": "Thikana | Summer",
      "og:description": "A wishlist by Gita with 0 places.",
      "og:image": `${site.url}/OpenGraph.png`,
    });

    await guest.site.patch(path, { listingId: place.id, saved: true });
    const tags = await tagsOf(url);
    expect(tags).toMatchObject({
      "og:description": "A wishlist by Gita with 1 place.",
      "og:url": site.url + url,
      robots: "noindex",
    });
    expect(tags["og:image"]).toContain("res.cloudinary.com");

    await guest.site.patch(path, { shared: false });
    expect(JSON.stringify(await tagsOf(url))).not.toContain("Summer");
  });
});
