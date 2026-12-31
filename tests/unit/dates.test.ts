import { describe, expect, test } from "bun:test";

import { parseDay } from "@/libs/format";
import { formatICS } from "@/libs/ics";
import { formatHour } from "@/constant/houseRules";
import { dayDate, nightsBetween, takenNights } from "@/libs/dates";

const iso = (date: Date) => date.toISOString().slice(0, 10);

test("a day is the same wherever the guest chose it", () => {
  for (const zone of ["+13:00", "+05:30", "Z", "-08:00", "-10:00"]) {
    expect(iso(dayDate(`2027-02-09T00:00:00${zone}`))).toBe("2027-02-09");
  }
});

test("nights are counted by day, not by hours", () => {
  expect(nightsBetween("2027-02-09T00:00:00+05:30", "2027-02-11T00:00:00+05:30")).toBe(2);
  expect(nightsBetween("2027-02-09", "2027-02-09")).toBe(0);
  expect(nightsBetween("2027-02-09", "2027-02-08")).toBe(-1);
  expect(nightsBetween("nonsense", "2027-02-08")).toBeNaN();
});

describe("taken nights", () => {
  const local = (date: number) => new Date(2027, 1, date);

  test("the checkout day stays free", () => {
    const nights = takenNights([{ startDate: local(9), endDate: local(12) }]);
    expect(nights.map((night) => night.getDate())).toEqual([9, 10, 11]);
  });

  test("a stay without nights takes nothing", () => {
    expect(takenNights([{ startDate: local(9), endDate: local(9) }])).toEqual([]);
  });

  test("a stay booked in another time zone takes the same days", () => {
    for (const zone of ["Z", "+05:30", "-05:00", "+13:00"]) {
      const nights = takenNights([
        {
          startDate: new Date(`2027-02-09T00:00:00${zone}`),
          endDate: new Date(`2027-02-11T00:00:00${zone}`),
        },
      ]);
      expect(nights.map((night) => night.getDate())).toEqual([9, 10]);
      expect(nights.every((night) => night.getHours() === 0)).toBe(true);
    }
  });
});

test("days in the address are read as they are written", () => {
  const date = parseDay("2027-02-09T00:00:00+05:30")!;
  expect([date.getFullYear(), date.getMonth(), date.getDate()]).toEqual([2027, 1, 9]);
  for (const junk of [undefined, null, "", "soon", "2027-13-45", "9/2/2027"]) {
    expect(parseDay(junk)).toBeUndefined();
  }
});

test.each([
  ["00:00", "12:00 am"],
  ["09:00", "9:00 am"],
  ["12:00", "12:00 pm"],
  ["23:00", "11:00 pm"],
])("%s reads as %s", (time, text) => {
  expect(formatHour(time)).toBe(text);
});

describe("calendar file", () => {
  const event = {
    id: "abc",
    title: "Stay at Quiet, \"simple\" place; near the river\nand the sea",
    place: "Digha",
    pin: [21.6, 87.5],
    url: "https://example.com/trips/abc",
    start: new Date("2027-02-09T00:00:00+05:30"),
    end: new Date("2027-02-11T00:00:00+05:30"),
    checkIn: "14:00",
    checkOut: "11:00",
  };
  const unfold = (text: string) => text.replace(/\r\n /g, "");

  test("uses the local time of the place when it is known", () => {
    const file = formatICS(event);
    expect(file).toContain("DTSTART:20270209T140000\r\n");
    expect(file).toContain("DTEND:20270211T110000\r\n");
    expect(file).toContain("GEO:21.6;87.5\r\n");
  });

  test("covers whole days otherwise, with the checkout day", () => {
    const file = formatICS({ ...event, checkIn: null });
    expect(file).toContain("DTSTART;VALUE=DATE:20270209\r\n");
    expect(file).toContain("DTEND;VALUE=DATE:20270212\r\n");
  });

  test("special characters can't break the file", () => {
    expect(unfold(formatICS(event))).toContain(
      'SUMMARY:Stay at Quiet\\, "simple" place\\; near the river\\nand the sea\r\n'
    );
  });

  test("long lines are folded without cutting a letter in half", () => {
    const title = "নদীর ধারে শান্ত বাড়ি ".repeat(12).trim();
    const file = formatICS({ ...event, title });
    expect(
      file.split("\r\n").every((line) => Buffer.byteLength(line) <= 75)
    ).toBe(true);
    expect(unfold(file)).toContain(`SUMMARY:${title}\r\n`);
  });

  test("leaves out a place and pin that aren't known", () => {
    const file = formatICS({ ...event, place: null, pin: [] });
    expect(file).not.toContain("LOCATION");
    expect(file).not.toContain("GEO");
  });
});
