import prisma from "@/libs/prismadb";
import { withRatings } from "@/libs/ratings";

// Places in the order of the ids. Deleted ones are left out.
const getListingsByIds = async (ids: string[]) => {
  if (!ids.length) return [];
  const listings = await prisma.listing.findMany({ where: { id: { in: ids } } });
  listings.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
  return withRatings(listings);
};

export default getListingsByIds;
