import { Prisma } from "@prisma/client";

import prisma from "@/libs/prismadb";
import { DAY, dayNumber, firstMoment, nightsBetween } from "@/libs/dates";
import { MAX_NIGHTS, priceStay } from "@/libs/pricing";

export class BookingError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

// Matches reservations that share a night with the stay. A stay can start on the
// day another one ends, also when the guests are in different time zones: this
// compares calendar days, not exact times.
export const overlapping = (start: Date, end: Date) => ({
  startDate: { lt: firstMoment(dayNumber(end)) },
  endDate: { gte: firstMoment(dayNumber(start) + 1) },
});

export const isAvailable = async (
  listingId: string,
  start: Date,
  end: Date,
  db: Pick<typeof prisma, "reservation" | "blockedDate"> = prisma
) => {
  const query = {
    where: { listingId, ...overlapping(start, end) },
    select: { id: true },
  };
  return (
    !(await db.reservation.findFirst(query)) &&
    !(await db.blockedDate.findFirst(query))
  );
};

// Razorpay keeps short texts with an order, so each fee gets its own
export const feesToNotes = (fees: { name: string; amount: number }[]) =>
  Object.fromEntries(
    fees.map(({ name, amount }, index) => [`fee${index}`, `${amount} ${name}`])
  );

export const feesFromNotes = (notes: Record<string, string>) => {
  const fees = [];
  for (let index = 0; notes[`fee${index}`]; index++) {
    const [amount, ...name] = notes[`fee${index}`].split(" ");
    fees.push({ name: name.join(" "), amount: Number(amount) });
  }
  return fees;
};

// Every transaction that takes days of a place must call this before it checks
// them. Two at once then change the same version, so MongoDB stops one of them and
// withRetry runs it again. Returns false if the place is gone.
export const raiseVersion = async (
  tx: Pick<Prisma.TransactionClient, "listing">,
  listingId: string
) => {
  const listing = await tx.listing.findUnique({
    where: { id: listingId },
    select: { version: true },
  });
  if (!listing) return false;
  // Not `increment`: on places made before versions existed it would store null
  // every time, and a change that changes nothing doesn't collide
  await tx.listing.updateMany({
    where: { id: listingId },
    data: { version: listing.version + 1 },
  });
  return true;
};

// Checks a requested stay and prices it from the database
export const quoteStay = async (body: any) => {
  const { listingId, startDate, endDate } = body ?? {};
  const start = new Date(startDate);
  const end = new Date(endDate);
  const nights = nightsBetween(start, end);

  if (typeof listingId !== "string" || !/^[a-f\d]{24}$/i.test(listingId)) {
    throw new BookingError("Invalid listing", 400);
  }
  if (!startDate || !endDate || !(nights >= 1)) {
    throw new BookingError("Please choose at least one night", 400);
  }
  if (nights > MAX_NIGHTS) {
    throw new BookingError(`You can book up to ${MAX_NIGHTS} nights`, 400);
  }
  // "Today" can start up to a day earlier in the guest's time zone
  if (start.getTime() < Date.now() - 2 * DAY) {
    throw new BookingError("These dates are in the past", 400);
  }

  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
    select: {
      price: true,
      weekendPrice: true,
      cleaningFee: true,
      fees: true,
      discounts: true,
    },
  });
  if (!listing) {
    throw new BookingError("This place isn't available any more", 404);
  }
  if (!(await isAvailable(listingId, start, end))) {
    throw new BookingError("These dates are not available any more", 409);
  }

  const { total, ...parts } = priceStay(listing, start, end);
  return {
    listingId,
    start,
    end,
    totalPrice: total,
    cleaningFee: parts.cleaningFee,
    discount: parts.discount,
    fees: parts.fees,
  };
};
