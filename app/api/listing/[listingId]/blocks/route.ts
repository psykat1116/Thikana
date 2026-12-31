import { NextResponse } from "next/server";

import prisma from "@/libs/prismadb";
import { DAY, nightsBetween } from "@/libs/dates";
import { withRetry } from "@/libs/retry";
import { overlapping, raiseVersion } from "@/libs/booking";
import getCurrentUser from "@/actions/getCurrentUser";

const MAX_DAYS = 730;
const MAX_BLOCKS = 100;

const fail = (error: string, status: number) =>
  NextResponse.json({ error }, { status });

// Closes days of a place, so nobody can book them
export async function POST(
  request: Request,
  { params }: { params: Promise<{ listingId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return fail("Please log in first", 401);

  const { listingId } = await params;
  const listing = /^[a-f\d]{24}$/i.test(listingId)
    ? await prisma.listing.findFirst({
        where: { id: listingId, userId: user.id },
        select: { id: true },
      })
    : null;
  if (!listing) return fail("Listing not found", 404);

  const body = await request.json().catch(() => null);
  const startDate = new Date(body?.startDate ?? "");
  const endDate = new Date(body?.endDate ?? "");
  const days = nightsBetween(startDate, endDate);
  if (!(days >= 1)) return fail("Please choose at least one day", 400);
  if (days > MAX_DAYS) return fail("You can close up to two years at once", 400);
  // "Today" can start up to a day earlier in the host's time zone
  if (startDate.getTime() < Date.now() - 2 * DAY) {
    return fail("These days are in the past", 400);
  }

  const block = () =>
    prisma.$transaction(async (tx) => {
      // Bookings do this too, so both can't take a day at once
      await raiseVersion(tx, listingId);
      const clash = { where: { listingId, ...overlapping(startDate, endDate) } };
      if (await tx.reservation.findFirst(clash)) {
        return "A guest has booked some of these days";
      }
      if (await tx.blockedDate.findFirst(clash)) {
        return "Some of these days are already closed";
      }
      if ((await tx.blockedDate.count({ where: { listingId } })) >= MAX_BLOCKS) {
        return "You have closed too many separate periods. Open some again first.";
      }
      await tx.blockedDate.create({ data: { listingId, startDate, endDate } });
    });
  const problem = await withRetry(block);
  return problem ? fail(problem, 409) : NextResponse.json({ ok: true });
}
