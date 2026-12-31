import { plural, formatPrice } from "@/libs/format";
import { DAY, dayNumber } from "@/libs/dates";

export const MAX_NIGHTS = 365;

export interface Rates {
  price: number;
  weekendPrice?: number | null;
  cleaningFee?: number | null;
  fees: { name: string; amount: number; perNight: boolean }[];
  discounts: { nights: number; percent: number }[];
}

// The price of a booked stay. It is read from the booking, because the host may
// have changed the prices since.
export const paidLines = (stay: {
  totalPrice: number;
  cleaningFee: number | null;
  discount: number | null;
  fees: { name: string; amount: number }[];
}) => {
  const cleaningFee = stay.cleaningFee ?? 0;
  const discount = stay.discount ?? 0;
  const otherFees = stay.fees.reduce((sum, { amount }) => sum + amount, 0);
  const lines: [string, number][] = [
    ["Nights", stay.totalPrice - cleaningFee - otherFees + discount],
  ];
  if (discount) lines.push(["Long-stay discount", -discount]);
  if (cleaningFee) lines.push(["Cleaning fee", cleaningFee]);
  for (const { name, amount } of stay.fees) lines.push([name, amount]);
  return lines;
};

const isWeekend = (day: number) =>
  [5, 6].includes(new Date(day * DAY).getUTCDay());

// What a stay costs. The browser uses this to show the price and the server to
// charge it, so both always agree.
export const priceStay = (rates: Rates, start: Date, end: Date) => {
  const first = dayNumber(start);
  const nights = dayNumber(end) - first;
  const weekend = rates.weekendPrice
    ? Array.from({ length: nights }, (_, i) => first + i).filter(isWeekend).length
    : 0;
  const weekdays = nights - weekend;

  const weekdayTotal = weekdays * rates.price;
  const weekendTotal = weekend * (rates.weekendPrice ?? 0);
  // Discounts don't add up: the guest gets the best one their stay reaches
  const percent = Math.max(
    0,
    ...rates.discounts
      .filter((discount) => nights >= discount.nights)
      .map((discount) => discount.percent)
  );
  const discount = Math.round(((weekdayTotal + weekendTotal) * percent) / 100);
  const fees = rates.fees.map(({ name, amount, perNight }) => ({
    name,
    amount: perNight ? amount * nights : amount,
  }));
  const cleaningFee = rates.cleaningFee ?? 0;

  const lines: [string, number][] = [];
  if (weekdays) {
    lines.push([
      `${formatPrice(rates.price)} × ${plural(weekdays, "night")}`,
      weekdayTotal,
    ]);
  }
  if (weekend) {
    lines.push([
      `${formatPrice(rates.weekendPrice!)} × ${plural(weekend, "weekend night")}`,
      weekendTotal,
    ]);
  }
  if (discount) {
    lines.push([`Long-stay discount (${percent}%)`, -discount]);
  }
  if (cleaningFee) lines.push(["Cleaning fee", cleaningFee]);
  for (const { name, amount } of fees) lines.push([name, amount]);

  return {
    nights,
    lines,
    discount,
    cleaningFee,
    fees,
    // Every line is part of the total, so the breakdown always adds up
    total: lines.reduce((sum, [, amount]) => sum + amount, 0),
  };
};
