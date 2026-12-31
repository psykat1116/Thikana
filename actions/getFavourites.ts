import prisma from "@/libs/prismadb";
import { withRatings } from "@/libs/ratings";
import getCurrentUser from "./getCurrentUser";

const getFavourites = async () => {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return [];
    }
    const favourites = await prisma.listing.findMany({
      where: {
        id: {
          in: [...(currentUser.favouriteIds || [])],
        },
      },
    });
    return withRatings(favourites);
  } catch (error: any) {
    throw new Error(error);
  }
};

export default getFavourites;
