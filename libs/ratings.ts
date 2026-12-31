import prisma from "@/libs/prismadb";
import { RatingSummary } from "@/types/Listing";

// Adds the average rating to each listing that has reviews
export const withRatings = async <T extends { id: string }>(
  listings: T[]
): Promise<(T & { rating?: RatingSummary })[]> => {
  const groups = await prisma.review.groupBy({
    by: ["listingId"],
    where: { listingId: { in: listings.map(({ id }) => id) } },
    _avg: { rating: true },
    _count: true,
  });
  const ratings = new Map(
    groups.map((group) => [
      group.listingId,
      { average: group._avg.rating ?? 0, count: group._count },
    ])
  );
  return listings.map((listing) => ({
    ...listing,
    rating: ratings.get(listing.id),
  }));
};
