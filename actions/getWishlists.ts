import prisma from "@/libs/prismadb";
import { WishlistSummary } from "@/types/Wishlist";
import getListingsByIds from "@/actions/getListingsByIds";

const COVERS = 3;

const getWishlists = async (userId: string): Promise<WishlistSummary[]> => {
  const lists = await prisma.wishlist.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
  const listings = await prisma.listing.findMany({
    where: { id: { in: lists.flatMap(({ listingIds }) => listingIds) } },
    select: { id: true, imageSrc: true },
  });
  const photos = new Map(listings.map(({ id, imageSrc }) => [id, imageSrc]));
  return lists.map(({ id, name, shareId, listingIds }) => {
    // Places that were deleted since are left out
    const existing = listingIds.filter((item) => photos.has(item));
    return {
      id,
      name,
      shareId,
      listingIds: existing,
      covers: existing.slice(0, COVERS).map((item) => photos.get(item)!),
    };
  });
};

// One list with its places: for its owner by id, for others by the share link
export const getWishlist = async (
  where: { id: string; userId: string } | { shareId: string }
) => {
  if ("id" in where && !/^[a-f\d]{24}$/i.test(where.id)) return null;
  const list = await prisma.wishlist.findFirst({
    where,
    include: { user: { select: { name: true } } },
  });
  return list && { list, listings: await getListingsByIds(list.listingIds) };
};

export default getWishlists;
