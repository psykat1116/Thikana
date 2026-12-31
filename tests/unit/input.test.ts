import { describe, expect, test } from "bun:test";

import { InputError } from "@/libs/input";
import { parseListing } from "@/libs/listingInput";
import { parseProfile } from "@/libs/profileInput";

const PHOTO = "https://res.cloudinary.com/demo/a.jpg";
const valid = {
  title: " River house ",
  description: "Quiet",
  category: "Beach",
  locationValue: "IN",
  images: [PHOTO],
  guestCount: 2,
  roomCount: 1,
  bathroomCount: 1,
  price: "1500", // Text, because it comes from a form
};
const listing = (changes: object = {}) => parseListing({ ...valid, ...changes });

describe("a listing", () => {
  test("the smallest valid one", () => {
    const result = listing();
    expect(result).toMatchObject({ title: "River house", price: 1500, imageSrc: PHOTO });
    // Missing details stay untouched instead of being removed
    expect(result.weekendPrice).toBeUndefined();
    expect(result.fees).toBeUndefined();
    expect(result.pin).toBeUndefined();
  });

  test("unknown fields are dropped", () => {
    const result = listing({ userId: "someone", id: "x", version: 9 });
    expect(result).not.toContainAnyKeys(["userId", "id", "version"]);
  });

  test.each<[string, object]>([
    ["no title", { title: "  " }],
    ["a title that isn't text", { title: { $ne: 1 } }],
    ["a long title", { title: "a".repeat(101) }],
    ["no description", { description: "" }],
    ["a long description", { description: "a".repeat(3001) }],
    ["an unknown category", { category: "Moon" }],
    ["an unknown country", { locationValue: "XX" }],
    ["no photo", { images: [] }],
    ["photos that aren't a list", { images: PHOTO }],
    ["too many photos", { images: Array.from({ length: 11 }, (_, i) => PHOTO + i) }],
    ["a photo from elsewhere", { images: ["https://evil.example/a.jpg"] }],
    ["a script as photo", { images: ["javascript:alert(1)"] }],
    ["no guests", { guestCount: 0 }],
    ["half a room", { roomCount: 1.5 }],
    ["too many bathrooms", { bathroomCount: 51 }],
    ["no price", { price: "" }],
    ["a free place", { price: 0 }],
    ["a negative price", { price: -5 }],
    ["a price in words", { price: "cheap" }],
    ["a huge price", { price: 1000001 }],
    ["a bad weekend price", { weekendPrice: -1 }],
    ["a bad cleaning fee", { cleaningFee: 1.5 }],
    ["a long city", { city: "a".repeat(81) }],
    ["a long neighbourhood", { neighbourhood: "a".repeat(1501) }],
    ["too many beds", { beds: 51 }],
    ["an unknown amenity", { amenities: ["Dragon"] }],
    ["a bad time", { checkInTime: "14:30" }],
    ["a bad house rule", { petsAllowed: "maybe" }],
    ["a pin off the map", { pin: [91, 0] }],
    ["half a pin", { pin: [10] }],
    ["a pin in words", { pin: ["10", "20"] }],
  ])("refuses %s", (_, changes) => {
    expect(() => listing(changes)).toThrow(InputError);
  });

  test("refuses nothing at all", () => {
    expect(() => parseListing(null)).toThrow(InputError);
  });

  test("a photo it already has may come from anywhere", () => {
    const old = "https://old.example/a.jpg";
    expect(parseListing({ ...valid, images: [old] }, [old]).images).toEqual([old]);
  });

  test("the same photo twice counts once", () => {
    expect(listing({ images: [PHOTO, PHOTO] }).images).toEqual([PHOTO]);
  });

  test("empty details are removed", () => {
    const result = listing({
      weekendPrice: "",
      cleaningFee: "0",
      city: " ",
      beds: 0,
      petsAllowed: "",
      pin: null,
    });
    expect(result).toMatchObject({
      weekendPrice: null,
      cleaningFee: null,
      city: null,
      beds: null,
      petsAllowed: null,
      pin: [],
    });
  });

  test("“not allowed” isn't the same as empty", () => {
    expect(listing({ petsAllowed: "false" }).petsAllowed).toBe(false);
    expect(listing({ petsAllowed: false }).petsAllowed).toBe(false);
  });

  test("pins are rounded to about 10 cm", () => {
    expect(listing({ pin: [21.62678912345, 87.5] }).pin).toEqual([21.626789, 87.5]);
  });
});

describe("fees", () => {
  const fee = (name: unknown, amount: unknown, perNight: unknown = "false") => ({
    name,
    amount,
    perNight,
  });

  test("are cleaned up, and empty rows are skipped", () => {
    expect(listing({ fees: [fee(" Tea ", "35", "true"), fee("", "")] }).fees).toEqual([
      { name: "Tea", amount: 35, perNight: true },
    ]);
  });

  test.each<[string, unknown]>([
    ["something that isn't a list", "x"],
    ["no name", [fee("", 5)]],
    ["no amount", [fee("Tea", "")]],
    ["a free fee", [fee("Tea", 0)]],
    ["a negative fee", [fee("Tea", -5)]],
    ["a huge fee", [fee("Tea", 100001)]],
    ["a long name", [fee("a".repeat(31), 5)]],
    ["an emoji, which Razorpay refuses", [fee("Tea 🍵", 5)]],
    ["the same name twice", [fee("Tea", 5), fee("tea ", 6)]],
    ["six fees", [1, 2, 3, 4, 5, 6].map((n) => fee(`Fee ${n}`, 5))],
    ["a name that isn't text", [fee({ $ne: 1 }, 5)]],
  ])("refuse %s", (_, fees) => {
    expect(() => listing({ fees })).toThrow(InputError);
  });
});

describe("discounts", () => {
  test("are sorted by nights", () => {
    const discounts = [
      { nights: "28", percent: "30" },
      { nights: "7", percent: "10" },
      { nights: "", percent: "" },
    ];
    expect(listing({ discounts }).discounts).toEqual([
      { nights: 7, percent: 10 },
      { nights: 28, percent: 30 },
    ]);
  });

  test.each<[string, unknown]>([
    ["something that isn't a list", {}],
    ["one night", [{ nights: 1, percent: 10 }]],
    ["more than a year", [{ nights: 366, percent: 10 }]],
    ["nothing off", [{ nights: 7, percent: 0 }]],
    ["more than 90%", [{ nights: 7, percent: 91 }]],
    ["two for the same nights", [{ nights: 7, percent: 5 }, { nights: "7", percent: 6 }]],
    ["six of them", [2, 3, 4, 5, 6, 7].map((nights) => ({ nights, percent: 5 }))],
  ])("refuse %s", (_, discounts) => {
    expect(() => listing({ discounts })).toThrow(InputError);
  });
});

describe("a profile", () => {
  const profile = (changes: object = {}, photo: string | null = null) =>
    parseProfile({ name: "Asha", ...changes }, photo);

  test("only the name is needed", () => {
    expect(profile().name).toBe("Asha");
    expect(profile().about).toBeUndefined();
  });

  test("empty answers are removed", () => {
    expect(profile({ about: "", work: " " })).toMatchObject({ about: null, work: null });
  });

  test("it can't change the email", () => {
    expect(profile({ email: "new@example.com" })).not.toContainKey("email");
  });

  test.each<[string, object]>([
    ["no name", { name: " " }],
    ["a long name", { name: "a".repeat(61) }],
    ["a long text", { about: "a".repeat(501) }],
    ["a long fact", { hobby: "a".repeat(61) }],
    ["an unknown language", { languages: ["Klingon"] }],
    ["languages that aren't a list", { languages: "Hindi" }],
    ["a photo from elsewhere", { image: "https://evil.example/a.jpg" }],
    ["a photo that isn't text", { image: {} }],
  ])("refuses %s", (_, changes) => {
    expect(() => profile(changes)).toThrow(InputError);
  });

  test("the photo from Google may stay", () => {
    const photo = "https://lh3.googleusercontent.com/a";
    expect(profile({ image: photo }, photo).image).toBe(photo);
  });
});
