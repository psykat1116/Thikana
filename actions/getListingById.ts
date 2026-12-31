import prisma from "@/libs/prismadb";
import { publicProfile } from "@/libs/profile";

interface IParams {
  listingId?: string;
}

const getListingById = async (params: IParams) => {
  try {
    const { listingId } = params;
    // A mistyped address can't belong to any listing, and the database rejects it
    if (!listingId || !/^[a-f\d]{24}$/i.test(listingId)) {
      return null;
    }
    const listing = await prisma.listing.findUnique({
      where: {
        id: listingId,
      },
      include: {
        user: { select: publicProfile },
      },
    });
    if (!listing) {
      return null;
    }
    return listing;
  } catch (error:any) {
    throw new Error(error);
  }
};

export default getListingById;