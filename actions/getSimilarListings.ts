import { Listing } from "@/types/Listing";

import prisma from "@/libs/prismadb";
import { withRatings } from "@/libs/ratings";

const COUNT = 8;

// Other places in the same country, topped up with places of the same category
const getSimilarListings = async ({ id, locationValue, category }: Listing) => {
  const nearby = await prisma.listing.findMany({
    where: { id: { not: id }, locationValue },
    orderBy: { createdAt: "desc" },
    take: COUNT,
  });
  const alike =
    nearby.length < COUNT
      ? await prisma.listing.findMany({
          where: {
            id: { not: id },
            category,
            locationValue: { not: locationValue },
          },
          orderBy: { createdAt: "desc" },
          take: COUNT - nearby.length,
        })
      : [];
  return withRatings([...nearby, ...alike]);
};

export default getSimilarListings;
