import { NextResponse } from "next/server";

import prisma from "@/libs/prismadb";
import { withRetry } from "@/libs/retry";
import { refundOnce } from "@/libs/razorpay";
import getCurrentUser from "@/actions/getCurrentUser";
import { canCancel, isRefundable } from "@/libs/cancellation";

interface IParams {
  reservationId?: string;
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<IParams> }
) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: "Not authorized" }, { status: 401 });
  }

  const { reservationId } = await params;
  if (!reservationId || !/^[a-f\d]{24}$/i.test(reservationId)) {
    return NextResponse.json({ error: "Invalid Id" }, { status: 400 });
  }

  const reservation = await prisma.reservation.findFirst({
    where: {
      id: reservationId,
      OR: [{ userId: currentUser.id }, { listing: { userId: currentUser.id } }],
    },
    include: { payment: true, listing: { select: { userId: true } } },
  });
  if (!reservation) {
    return NextResponse.json(
      { error: "Reservation not found" },
      { status: 404 }
    );
  }
  if (!canCancel(reservation.startDate)) {
    return NextResponse.json(
      { error: "This stay has already started, so it can't be cancelled" },
      { status: 409 }
    );
  }

  const { payment } = reservation;
  const byHost = reservation.listing.userId === currentUser.id;
  const refunded = !!payment && isRefundable(reservation.startDate, byHost);

  // Refund first: if it fails, the booking stays and the guest can try again
  if (refunded) {
    try {
      await refundOnce(payment.paymentId);
    } catch (error: any) {
      console.log("[REFUND_ERROR]", payment.paymentId, error?.error ?? error);
      return NextResponse.json(
        { error: "The refund failed, so nothing was cancelled. Please try again." },
        { status: 502 }
      );
    }
  }

  const cancel = () => prisma.$transaction(async (tx) => {
    if (payment) {
      // Keeps the payment ID, and stops a late webhook from booking it again
      const record = {
        status: refunded ? "refunded" : "cancelled",
        paymentId: payment.paymentId,
      };
      await tx.bookingOrder.upsert({
        where: { id: payment.orderId },
        create: { id: payment.orderId, ...record },
        update: record,
      });
    }
    await tx.reservation.deleteMany({ where: { id: reservation.id } });
  });
  await withRetry(cancel);

  return NextResponse.json({ refunded });
}
