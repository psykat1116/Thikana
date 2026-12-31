import { NextResponse } from "next/server";

import prisma from "@/libs/prismadb";
import { withRetry } from "@/libs/retry";
import getCurrentUser from "@/actions/getCurrentUser";
import { ASPECTS, canReview, MAX_COMMENT } from "@/libs/reviews";

const fail = (error: string, status: number) =>
  NextResponse.json({ error }, { status });

// Creates the review of a stay, or replaces the one the guest wrote before
export async function POST(request: Request) {
  const currentUser = await getCurrentUser();
  if (!currentUser) return fail("Please log in first", 401);

  const body = await request.json().catch(() => null);
  const { reservationId, rating } = body ?? {};
  const comment = typeof body?.comment === "string" ? body.comment.trim() : "";

  if (
    typeof reservationId !== "string" ||
    !/^[a-f\d]{24}$/i.test(reservationId)
  ) {
    return fail("Invalid reservation", 400);
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return fail("Please choose 1 to 5 stars", 400);
  }
  if (!comment) return fail("Please write a few words about your stay", 400);
  if (comment.length > MAX_COMMENT) {
    return fail(`Reviews can have at most ${MAX_COMMENT} characters`, 400);
  }

  // Left out or empty means the guest gave no opinion on it
  const aspects = ASPECTS.map(({ key }) => [key, body[key] || null] as const);
  const isStars = (value: unknown) =>
    value === null ||
    (Number.isInteger(value) && Number(value) >= 1 && Number(value) <= 5);
  if (!aspects.every(([, value]) => isStars(value))) {
    return fail("Please choose 1 to 5 stars", 400);
  }
  const answers = { rating, comment, ...Object.fromEntries(aspects) };

  const reservation = await prisma.reservation.findFirst({
    where: { id: reservationId, userId: currentUser.id },
    include: { listing: { select: { userId: true } } },
  });
  if (!reservation) return fail("Reservation not found", 404);
  if (reservation.listing.userId === currentUser.id) {
    return fail("You can't review your own place", 403);
  }
  if (!canReview(reservation.endDate)) {
    return fail("You can review this place after your stay", 409);
  }

  const review = await withRetry(() =>
    prisma.review.upsert({
      where: { id: reservation.id },
      create: {
        id: reservation.id,
        userId: currentUser.id,
        listingId: reservation.listingId,
        ...answers,
      },
      update: answers,
    })
  );
  return NextResponse.json(review);
}
