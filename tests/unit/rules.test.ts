import { describe, expect, test } from "bun:test";
import { createHmac } from "crypto";

import { isSignedBy } from "@/libs/razorpay";
import { withRetry } from "@/libs/retry";
import { isOrderKey } from "@/libs/orderRequest";
import { feesFromNotes, feesToNotes } from "@/libs/booking";
import { formatPrice, plural } from "@/libs/format";
import { parseRecent, rememberVisit } from "@/libs/recent";
import { photosOf } from "@/libs/photos";
import { placeName } from "@/libs/places";
import { AREA_RADIUS, roughPin } from "@/libs/location";
import { canCancel, isRefundable } from "@/libs/cancellation";
import { canReview, formatRating, isTopRated } from "@/libs/reviews";

const HOUR = 60 * 60 * 1000;
const inHours = (hours: number) => new Date(Date.now() + hours * HOUR);

describe("cancelling", () => {
  test("is possible until check-in", () => {
    expect(canCancel(inHours(1))).toBe(true);
    expect(canCancel(inHours(-1))).toBe(false);
  });

  test("guests get their money back up to 48 hours before", () => {
    expect(isRefundable(inHours(48.1))).toBe(true);
    expect(isRefundable(inHours(47.9))).toBe(false);
  });

  test("hosts always refund", () => {
    expect(isRefundable(inHours(1), true)).toBe(true);
  });
});

describe("reviews", () => {
  test("open once the stay is over", () => {
    expect(canReview(inHours(-1))).toBe(true);
    expect(canReview(inHours(1))).toBe(false);
  });

  test("the badge needs 10 reviews and 4.5 stars", () => {
    expect(isTopRated({ count: 10, average: 4.5 })).toBe(true);
    expect(isTopRated({ count: 9, average: 5 })).toBe(false);
    expect(isTopRated({ count: 50, average: 4.49 })).toBe(false);
    expect(isTopRated(undefined)).toBe(false);
  });

  test("averages have one or two decimals", () => {
    expect([5, 4.5, 4.6666].map(formatRating)).toEqual(["5.0", "4.5", "4.67"]);
  });
});

describe("the rough location", () => {
  const metres = ([lat1, lng1]: number[], [lat2, lng2]: number[]) => {
    const rad = Math.PI / 180;
    const x = (lng2 - lng1) * rad * Math.cos(((lat1 + lat2) / 2) * rad);
    return Math.hypot(x, (lat2 - lat1) * rad) * 6371000;
  };

  test("the place is always inside the circle", () => {
    for (let lat = -80; lat <= 80; lat += 7.123) {
      for (let lng = -179; lng <= 179; lng += 13.777) {
        expect(metres([lat, lng], roughPin([lat, lng]))).toBeLessThanOrEqual(AREA_RADIUS);
      }
    }
  });

  test("neighbours get the same spot, so it gives nothing away", () => {
    expect(roughPin([22.5712, 88.3631])).toEqual(roughPin([22.5689, 88.3645]));
    expect(roughPin([22.5712, 88.3631])).not.toEqual([22.5712, 88.3631]);
  });
});

describe("recently viewed", () => {
  const id = (n: number) => String(n).padStart(24, "0");

  test("ignores everything that isn't an id", () => {
    expect(parseRecent(undefined)).toEqual([]);
    expect(parseRecent(`${id(1)}.<script>.{"$ne":1}..${id(2)}`)).toEqual([id(1), id(2)]);
  });

  test("the newest comes first, once, and eight are kept", () => {
    // Just enough of a browser: a cookie that is there from the start
    const page = { cookie: `other=1; recent=${[1, 2, 3, 4, 5, 6, 7, 8].map(id).join(".")}` };
    (globalThis as any).document = page;
    const saved = () => page.cookie.match(/recent=([^;]*)/)![1].split(".");
    rememberVisit(id(3));
    expect(saved()).toEqual([3, 1, 2, 4, 5, 6, 7, 8].map(id));
    rememberVisit(id(9));
    expect(saved()).toEqual([9, 3, 1, 2, 4, 5, 6, 7].map(id));
    delete (globalThis as any).document;
  });
});

describe("payments", () => {
  const sign = (text: string) => createHmac("sha256", "secret").update(text).digest("hex");

  test("only the right signature is accepted", () => {
    expect(isSignedBy("secret", "a|b", sign("a|b"))).toBe(true);
    for (const wrong of [sign("a|c"), "", "short", undefined, null, 5, {}, "é".repeat(64)]) {
      expect(isSignedBy("secret", "a|b", wrong)).toBe(false);
    }
  });

  test("fees survive the trip through Razorpay's notes", () => {
    const fees = [
      { name: "30 min massage", amount: 70 },
      { name: "চা-নাস্তা", amount: 99 },
    ];
    const notes = { listingId: "x", ...feesToNotes(fees) } as Record<string, string>;
    expect(feesFromNotes(notes)).toEqual(fees);
    expect(feesFromNotes({})).toEqual([]);
  });

  test("keys must be long and simple", () => {
    expect(isOrderKey("a".repeat(16))).toBe(true);
    expect(isOrderKey("123e4567-e89b-12d3-a456-426614174000")).toBe(true);
    for (const wrong of [null, "", "short", "a".repeat(65), "with spaces in it....", "a:b:c:d:e:f:g:h:i"]) {
      expect(isOrderKey(wrong)).toBe(false);
    }
  });
});

describe("trying again", () => {
  const failing = (times: number, error: object) => {
    let calls = 0;
    return {
      calls: () => calls,
      run: async () => {
        if (++calls <= times) throw error;
        return "done";
      },
    };
  };

  test("happens when two requests collide", async () => {
    const work = failing(2, { code: "P2034" });
    expect(await withRetry(work.run)).toBe("done");
    expect(work.calls()).toBe(3);
  });

  test("stops after eight attempts", async () => {
    const work = failing(100, { code: "P2034" });
    await expect(withRetry(work.run)).rejects.toEqual({ code: "P2034" });
    expect(work.calls()).toBe(8);
  });

  test("doesn't happen for other problems", async () => {
    const work = failing(1, { code: "P2025" });
    await expect(withRetry(work.run)).rejects.toEqual({ code: "P2025" });
    expect(work.calls()).toBe(1);
  });
});

test("small texts", () => {
  expect(formatPrice(103686)).toBe("₹1,03,686");
  expect([0, 1, 2].map((count) => plural(count, "guest"))).toEqual([
    "0 guests",
    "1 guest",
    "2 guests",
  ]);
  expect(placeName("Digha", "India")).toBe("Digha, India");
  expect(placeName(null, "India")).toBe("India");
  expect(placeName()).toBe("");
});

test("old places without a photo list show their cover", () => {
  expect(photosOf({ images: [], imageSrc: "cover" })).toEqual(["cover"]);
  expect(photosOf({ images: ["a", "b"], imageSrc: "a" })).toEqual(["a", "b"]);
});
