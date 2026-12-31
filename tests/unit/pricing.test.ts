import { describe, expect, test } from "bun:test";

import { paidLines, priceStay, Rates } from "@/libs/pricing";

const date = (text: string) => new Date(`${text}T00:00:00Z`);
const base: Rates = { price: 1000, fees: [], discounts: [] };
// 4 January 2027 is a Monday
const price = (rates: Partial<Rates>, from: string, to: string) =>
  priceStay({ ...base, ...rates }, date(from), date(to));

describe("nights", () => {
  test("a plain stay costs the nights", () => {
    const quote = price({}, "2027-01-04", "2027-01-07");
    expect(quote.nights).toBe(3);
    expect(quote.total).toBe(3000);
    expect(quote.lines).toEqual([["₹1,000 × 3 nights", 3000]]);
  });

  test("one night is not plural", () => {
    expect(price({}, "2027-01-04", "2027-01-05").lines[0][0]).toBe("₹1,000 × 1 night");
  });

  test("the nights are the same in every time zone", () => {
    // Midnight in India, New York and New Zealand in summer
    for (const time of ["T00:00:00+05:30", "T00:00:00-05:00", "T00:00:00+13:00"]) {
      const stay = priceStay(
        { ...base, weekendPrice: 2000 },
        new Date(`2027-01-07${time}`),
        new Date(`2027-01-09${time}`)
      );
      expect(stay.nights).toBe(2);
      expect(stay.total).toBe(3000); // Thursday, and Friday as a weekend night
    }
  });

  test("a clock change in the middle doesn't add or lose a night", () => {
    const stay = priceStay(
      base,
      new Date("2027-03-27T00:00:00+01:00"),
      new Date("2027-03-30T00:00:00+02:00")
    );
    expect(stay.nights).toBe(3);
  });
});

describe("weekend price", () => {
  const rates = { weekendPrice: 1500 };

  test.each([
    ["Thursday night", "2027-01-07", "2027-01-08", 1000],
    ["Friday night", "2027-01-08", "2027-01-09", 1500],
    ["Saturday night", "2027-01-09", "2027-01-10", 1500],
    ["Sunday night", "2027-01-10", "2027-01-11", 1000],
    ["a whole week", "2027-01-04", "2027-01-11", 8000],
  ])("%s", (_, from, to, total) => {
    expect(price(rates, from, to).total).toBe(total);
  });

  test("a weekend stay has no line for weekdays", () => {
    expect(price(rates, "2027-01-08", "2027-01-10").lines).toEqual([
      ["₹1,500 × 2 weekend nights", 3000],
    ]);
  });

  test("it may be lower than the normal price", () => {
    expect(price({ weekendPrice: 500 }, "2027-01-08", "2027-01-10").total).toBe(1000);
  });
});

describe("fees", () => {
  test("the cleaning fee counts once", () => {
    expect(price({ cleaningFee: 300 }, "2027-01-04", "2027-01-07").total).toBe(3300);
  });

  test("other fees count per stay or per night", () => {
    const quote = price(
      {
        fees: [
          { name: "Parking", amount: 100, perNight: false },
          { name: "Breakfast", amount: 50, perNight: true },
        ],
      },
      "2027-01-04",
      "2027-01-07"
    );
    expect(quote.fees).toEqual([
      { name: "Parking", amount: 100 },
      { name: "Breakfast", amount: 150 },
    ]);
    expect(quote.total).toBe(3250);
  });
});

describe("discounts", () => {
  const discounts = [
    { nights: 3, percent: 20 },
    { nights: 7, percent: 10 },
    { nights: 28, percent: 30 },
  ];

  test.each([
    ["too short", "2027-01-04", "2027-01-06", 0],
    ["exactly long enough", "2027-01-04", "2027-01-07", 600],
    ["the biggest one wins, not the last", "2027-01-04", "2027-01-11", 1400],
    ["a month", "2027-01-04", "2027-02-01", 8400],
  ])("%s", (_, from, to, discount) => {
    expect(price({ discounts }, from, to).discount).toBe(discount);
  });

  test("they lower the nights, not the fees", () => {
    const quote = price(
      { cleaningFee: 1000, discounts: [{ nights: 2, percent: 50 }] },
      "2027-01-04",
      "2027-01-06"
    );
    expect(quote.total).toBe(1000 + 1000);
  });

  test("the result is always whole rupees", () => {
    const quote = price(
      { price: 333, discounts: [{ nights: 2, percent: 7 }] },
      "2027-01-04",
      "2027-01-07"
    );
    expect(Number.isInteger(quote.total)).toBe(true);
  });
});

test("the lines always add up to the total", () => {
  const quote = price(
    {
      weekendPrice: 1750,
      cleaningFee: 450,
      fees: [{ name: "Tea", amount: 35, perNight: true }],
      discounts: [{ nights: 5, percent: 13 }],
    },
    "2027-01-04",
    "2027-01-13"
  );
  expect(quote.lines.reduce((sum, [, amount]) => sum + amount, 0)).toBe(quote.total);
});

describe("the price of a booked stay", () => {
  test("a simple one has only its nights", () => {
    expect(
      paidLines({ totalPrice: 3000, cleaningFee: null, discount: null, fees: [] })
    ).toEqual([["Nights", 3000]]);
  });

  test("every part gets a line, and they add up", () => {
    const lines = paidLines({
      totalPrice: 7850,
      cleaningFee: 500,
      discount: 800,
      fees: [{ name: "Parking", amount: 150 }],
    });
    expect(lines).toEqual([
      ["Nights", 8000],
      ["Long-stay discount", -800],
      ["Cleaning fee", 500],
      ["Parking", 150],
    ]);
  });
});
