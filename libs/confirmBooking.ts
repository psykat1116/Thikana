import prisma from "@/libs/prismadb";
import { withRetry } from "@/libs/retry";
import { feesFromNotes, isAvailable, raiseVersion } from "@/libs/booking";
import razorpay, { refundOnce } from "@/libs/razorpay";

interface PaidOrder {
  orderId: string;
  paymentId: string;
  // Set when a signed-in guest asks, to make sure the order is theirs
  expectedUserId?: string;
}

type Outcome = "booked" | "rejected" | "refunded" | "cancelled" | "invalid";

// Turns a paid order into a reservation, or refunds it if the place was taken.
// The browser and the Razorpay webhook both call this, in any order, so running
// it again for the same order must give the same result.
export const confirmBooking = async ({
  orderId,
  paymentId,
  expectedUserId,
}: PaidOrder): Promise<Outcome> => {
  // What was booked comes from our own order, never from the browser
  const order = await razorpay.orders.fetch(orderId);
  const notes = (order.notes ?? {}) as Record<string, string>;
  const { userId, listingId, startDate, endDate, cleaningFee, discount } =
    notes;
  if (!userId || !listingId || !startDate || !endDate) return "invalid";
  if (expectedUserId && expectedUserId !== userId) return "invalid";

  const start = new Date(startDate);
  const end = new Date(endDate);
  const totalPrice = Number(order.amount) / 100;

  const book = () =>
    prisma.$transaction(
      async (tx): Promise<Outcome> => {
        // Must come first: a simultaneous booking of this listing conflicts here
        const exists = await raiseVersion(tx, listingId);

        const known = await tx.bookingOrder.findUnique({
          where: { id: orderId },
        });
        if (known) return known.status as Outcome;

        // Bookings made before BookingOrder existed
        const paid = await tx.payment.findFirst({ where: { orderId } });
        if (paid) return "booked";

        if (!exists || !(await isAvailable(listingId, start, end, tx))) {
          await tx.bookingOrder.create({
            data: { id: orderId, status: "rejected", paymentId },
          });
          return "rejected";
        }

        const reservation = await tx.reservation.create({
          data: {
            userId,
            listingId,
            startDate: start,
            endDate: end,
            totalPrice,
            cleaningFee: Number(cleaningFee) || null,
            discount: Number(discount) || null,
            fees: feesFromNotes(notes),
          },
        });
        await tx.payment.create({
          data: {
            userId,
            reservationId: reservation.id,
            paymentId,
            orderId,
            amount: totalPrice,
            currency: "INR",
          },
        });
        await tx.bookingOrder.create({
          data: { id: orderId, status: "booked", reservationId: reservation.id },
        });
        return "booked";
      },
      { maxWait: 5000, timeout: 10000 }
    );

  const outcome = await withRetry(book);
  if (outcome === "rejected") await refundOnce(paymentId);
  return outcome;
};
