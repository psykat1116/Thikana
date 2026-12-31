import { differenceInMonths } from "date-fns";

import prisma from "@/libs/prismadb";
import { HostStats } from "@/types/Listing";

// Totals over every place this host has
const getHostStats = async (userId: string): Promise<HostStats> => {
  const [listings, reviews] = await Promise.all([
    prisma.listing.aggregate({
      where: { userId },
      _count: true,
      _min: { createdAt: true },
    }),
    prisma.review.aggregate({
      where: { listing: { userId } },
      _avg: { rating: true },
      _count: true,
    }),
  ]);
  return {
    listings: listings._count,
    monthsHosting: listings._min.createdAt
      ? differenceInMonths(new Date(), listings._min.createdAt)
      : 0,
    rating: reviews._avg.rating
      ? { average: reviews._avg.rating, count: reviews._count }
      : undefined,
  };
};

export default getHostStats;
