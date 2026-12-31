import { NextResponse } from "next/server";

import prisma from "@/libs/prismadb";
import { withRetry } from "@/libs/retry";
import { photosOf } from "@/libs/photos";
import getCurrentUser from "@/actions/getCurrentUser";
import { InputError, isId } from "@/libs/input";
import { parseListing } from "@/libs/listingInput";

interface IParams {
  listingId?: string;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<IParams> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please log in first" }, { status: 401 });
  }

  const { listingId } = await params;
  if (!isId(listingId)) {
    return NextResponse.json({ error: "Invalid listingId" }, { status: 400 });
  }

  const current = await prisma.listing.findFirst({
    where: { id: listingId, userId: user.id },
  });
  if (!current) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }

  try {
    const data = parseListing(
      await request.json().catch(() => null),
      photosOf(current)
    );
    // A booking may change the same place at the same moment
    const listing = await withRetry(() =>
      prisma.listing.update({ where: { id: listingId }, data })
    );
    return NextResponse.json(listing);
  } catch (error) {
    if (error instanceof InputError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<IParams> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "You are Unauthorized" },
      { status: 401 }
    );
  }

  const { listingId } = await params;
  if (!isId(listingId)) {
    return NextResponse.json({ error: "Invalid listingId" }, { status: 400 });
  }

  // Deleting a listing deletes its bookings, so guests must be refunded
  // first. In one transaction, so a booking made at the same moment isn't missed.
  const remove = () =>
    prisma.$transaction(async (tx) => {
      const upcoming = await tx.reservation.findFirst({
        where: {
          listingId,
          listing: { userId: user.id },
          endDate: { gt: new Date() },
        },
        select: { id: true },
      });
      if (upcoming) return null;
      return tx.listing.deleteMany({
        where: { id: listingId, userId: user.id },
      });
    });
  const listing = await withRetry(remove);
  if (!listing) {
    return NextResponse.json(
      { error: "Cancel this listing's upcoming reservations first" },
      { status: 409 }
    );
  }

  return NextResponse.json(listing);
}
