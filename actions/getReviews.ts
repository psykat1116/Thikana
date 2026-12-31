import prisma from "@/libs/prismadb";
import { PublicReview } from "@/types/Listing";

const getReviews = async (listingId: string): Promise<PublicReview[]> =>
  prisma.review.findMany({
    where: { listingId },
    // Visitors see the reviewer's name and photo, nothing else about them
    select: {
      id: true,
      rating: true,
      comment: true,
      cleanliness: true,
      location: true,
      value: true,
      reply: true,
      repliedAt: true,
      createdAt: true,
      user: { select: { name: true, image: true } },
    },
    orderBy: { createdAt: "desc" },
  });

export default getReviews;
