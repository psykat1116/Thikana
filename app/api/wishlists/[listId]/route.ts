import crypto from "crypto";
import { NextResponse } from "next/server";

import prisma from "@/libs/prismadb";
import { InputError, isId, text } from "@/libs/input";
import { withRetry } from "@/libs/retry";
import { setFavourite } from "@/libs/favourites";
import { MAX_LIST_NAME } from "@/constant/wishlists";
import getCurrentUser from "@/actions/getCurrentUser";

interface Context {
  params: Promise<{ listId: string }>;
}

const fail = (error: string, status: number) =>
  NextResponse.json({ error }, { status });

// The list, only if it belongs to whoever is logged in
const findList = async ({ params }: Context) => {
  const user = await getCurrentUser();
  if (!user) return { problem: fail("Please log in first", 401) };
  const { listId } = await params;
  const list = isId(listId)
    ? await prisma.wishlist.findFirst({ where: { id: listId, userId: user.id } })
    : null;
  if (!list) return { problem: fail("List not found", 404) };
  return { user, list };
};

// Renames it ({ name }), starts or stops sharing ({ shared }), or adds or removes
// a place ({ listingId, saved })
export async function PATCH(request: Request, context: Context) {
  const { problem, user, list } = await findList(context);
  if (problem) return problem;

  const body = await request.json().catch(() => null);
  try {
    if (body?.name !== undefined) {
      await prisma.wishlist.update({
        where: { id: list.id },
        data: { name: text(body.name, "Name", MAX_LIST_NAME) },
      });
      return NextResponse.json({ ok: true });
    }

    if (typeof body?.shared === "boolean") {
      // Sharing again after stopping gives a new link, so the old one stays dead
      const shareId = body.shared
        ? (list.shareId ?? crypto.randomUUID())
        : null;
      await prisma.wishlist.update({
        where: { id: list.id },
        data: { shareId },
      });
      return NextResponse.json({ shareId });
    }

    const { listingId, saved } = body ?? {};
    if (!isId(listingId) || typeof saved !== "boolean") {
      return fail("Nothing to change", 400);
    }
    if (saved) {
      const listing = await prisma.listing.findUnique({
        where: { id: listingId },
        select: { id: true },
      });
      if (!listing) return fail("This place isn't available any more", 404);
      if (!user.favouriteIds.includes(listingId)) {
        await setFavourite(user.id, listingId, true);
      }
    }
    // Read again, so two places added at the same moment are both kept
    await withRetry(() =>
      prisma.$transaction(async (tx) => {
        const { listingIds } = await tx.wishlist.findUniqueOrThrow({
          where: { id: list.id },
        });
        const others = listingIds.filter((id) => id !== listingId);
        await tx.wishlist.update({
          where: { id: list.id },
          data: { listingIds: saved ? [...others, listingId] : others },
        });
      })
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof InputError) return fail(error.message, 400);
    throw error;
  }
}

// The places in it stay saved
export async function DELETE(request: Request, context: Context) {
  const { problem, list } = await findList(context);
  if (problem) return problem;
  await prisma.wishlist.deleteMany({ where: { id: list.id } });
  return NextResponse.json({ ok: true });
}
