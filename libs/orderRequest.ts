import { DAY } from "@/libs/dates";
import prisma from "@/libs/prismadb";
import { BookingError } from "@/libs/booking";

const STUCK = 30 * 1000; // Longer than Razorpay ever needs
const CHECK_EVERY = 250;
const MAX_CHECKS = 20;

interface Stay {
  listingId: string;
  start: Date;
  end: Date;
  totalPrice: number;
}

export const isOrderKey = (value: string | null): value is string =>
  !!value && /^[\w-]{16,64}$/.test(value);

// Creates an order once per key. Asking again with the same key gives the same
// order, even if both requests arrive together.
export const orderOnce = async (
  userId: string,
  key: string,
  stay: Stay,
  createOrder: () => Promise<string>
): Promise<string> => {
  const id = `${userId}:${key}`;
  await prisma.orderRequest.deleteMany({
    where: { createdAt: { lt: new Date(Date.now() - DAY) } },
  });

  for (let check = 0; check < MAX_CHECKS; check++) {
    const createdAt = new Date();
    // Only one request can create this id; the others wait for its result
    const isFirst = await prisma.orderRequest
      .create({
        data: {
          id,
          createdAt,
          listingId: stay.listingId,
          startDate: stay.start,
          endDate: stay.end,
          totalPrice: stay.totalPrice,
        },
      })
      .then(() => true)
      .catch((error) => {
        if (["P2002", "P2034"].includes(error?.code)) return false;
        throw error;
      });

    // `createdAt` makes sure we only touch our own attempt, not a newer one
    const own = { where: { id, createdAt } };
    if (isFirst) {
      try {
        const orderId = await createOrder();
        await prisma.orderRequest.updateMany({ ...own, data: { orderId } });
        return orderId;
      } catch (error) {
        // Let the guest try again with the same key
        await prisma.orderRequest.deleteMany(own);
        throw error;
      }
    }

    const known = await prisma.orderRequest.findUnique({ where: { id } });
    if (known) {
      if (
        known.listingId !== stay.listingId ||
        known.startDate.getTime() !== stay.start.getTime() ||
        known.endDate.getTime() !== stay.end.getTime()
      ) {
        throw new BookingError("This key was used for another stay", 422);
      }
      // The old order would charge the old price
      if (known.totalPrice !== stay.totalPrice) {
        throw new BookingError(
          "The price has just changed. Please check it and try again.",
          409
        );
      }
      if (known.orderId) return known.orderId;
      // The server stopped halfway, so nobody will finish this one
      if (known.createdAt.getTime() < Date.now() - STUCK) {
        await prisma.orderRequest.deleteMany({
          where: { id, createdAt: known.createdAt },
        });
        continue;
      }
    }
    await new Promise((resolve) => setTimeout(resolve, CHECK_EVERY));
  }
  throw new BookingError("Your payment is still being prepared. Please try again.", 503);
};
