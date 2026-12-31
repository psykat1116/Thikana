import prisma from "@/libs/prismadb";
import { withRetry } from "@/libs/retry";

// Adds or removes a saved place. The list is read again inside the transaction, so
// quick taps on several hearts don't overwrite each other.
export const setFavourite = (userId: string, listingId: string, saved: boolean) =>
  withRetry(() =>
    prisma.$transaction(async (tx) => {
      const { favouriteIds } = await tx.user.findUniqueOrThrow({
        where: { id: userId },
        select: { favouriteIds: true },
      });
      const others = favouriteIds.filter((id) => id !== listingId);
      await tx.user.update({
        where: { id: userId },
        data: { favouriteIds: saved ? [...others, listingId] : others },
      });
      if (saved) return;

      // A place that isn't saved any more doesn't belong in a list either
      const lists = await tx.wishlist.findMany({
        where: { userId, listingIds: { has: listingId } },
      });
      for (const { id, listingIds } of lists) {
        await tx.wishlist.update({
          where: { id },
          data: { listingIds: listingIds.filter((item) => item !== listingId) },
        });
      }
    })
  );
