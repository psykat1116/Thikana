import { randomUUID } from "crypto";
import { Prisma } from "@prisma/client";

import { db } from "./db";
import { clientFor } from "./client";

export const DAY = 24 * 60 * 60 * 1000;
export const PHOTO = "https://res.cloudinary.com/demo/image/upload/sample.jpg";
export const NO_ID = "f".repeat(24); // Looks like an id, but nothing has it

// Midnight UTC, a number of days from today
export const day = (offset: number) =>
  new Date(Math.floor(Date.now() / DAY) * DAY + offset * DAY);

// The same day as midnight in another time zone, such as 5.5 hours for India
export const midnight = (offset: number, zone: number) =>
  new Date(day(offset).getTime() - zone * 60 * 60 * 1000);

// The first Monday from that many days on
export const monday = (from: number) => {
  let offset = from;
  while (day(offset).getUTCDay() !== 1) offset++;
  return offset;
};

// Every test makes its own people and places, so tests can run at the same time
export const createPerson = async (data: Partial<Prisma.UserCreateInput> = {}) => {
  const user = await db.user.create({
    data: { name: "Test Person", email: `${randomUUID()}@example.com`, ...data },
  });
  return { ...user, email: user.email!, site: clientFor(user) };
};

export type Person = Awaited<ReturnType<typeof createPerson>>;

export const createPlace = (
  host: { id: string },
  data: Partial<Prisma.ListingUncheckedCreateInput> = {}
) =>
  db.listing.create({
    data: {
      userId: host.id,
      title: "Test place",
      description: "A calm place to stay.",
      imageSrc: PHOTO,
      images: [PHOTO],
      category: "Beach",
      roomCount: 1,
      bathroomCount: 1,
      guestCount: 2,
      locationValue: "IN",
      price: 1000,
      ...data,
    },
  });

// A paid stay, as confirming a booking saves it
export const createStay = async (
  guest: { id: string },
  place: { id: string },
  from: number,
  to: number,
  data: Partial<Prisma.ReservationUncheckedCreateInput> = {}
) => {
  const code = randomUUID().replaceAll("-", "");
  const totalPrice = data.totalPrice ?? 1000 * (to - from);
  const stay = await db.reservation.create({
    data: {
      userId: guest.id,
      listingId: place.id,
      startDate: day(from),
      endDate: day(to),
      ...data,
      totalPrice,
    },
  });
  const payment = await db.payment.create({
    data: {
      userId: guest.id,
      reservationId: stay.id,
      paymentId: `pay_${code}`,
      orderId: `order_${code}`,
      amount: totalPrice,
      currency: "INR",
    },
  });
  await db.bookingOrder.create({
    data: { id: payment.orderId, status: "booked", reservationId: stay.id },
  });
  return { ...stay, payment };
};

export const createReview = (
  stay: { id: string; userId: string; listingId: string },
  rating: number,
  data: Partial<Prisma.ReviewUncheckedCreateInput> = {}
) =>
  db.review.create({
    data: {
      id: stay.id,
      userId: stay.userId,
      listingId: stay.listingId,
      rating,
      comment: "Lovely stay",
      ...data,
    },
  });

// What the edit form sends for a place
export const formFor = (place: object, changes: object = {}) => ({
  ...place,
  ...changes,
});
