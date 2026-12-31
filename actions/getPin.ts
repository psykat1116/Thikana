import prisma from "@/libs/prismadb";
import { roughPin } from "@/libs/location";
import { ListingPin } from "@/types/Listing";

// The exact spot is only for the host and for guests who booked the place.
// Everyone else gets the middle of a rough area.
const getPin = async (
  listingId: string,
  userId?: string
): Promise<ListingPin> => {
  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
    select: { pin: true, userId: true },
  });
  if (!listing || listing.pin.length !== 2) return { pin: [], isExact: false };

  const isExact =
    !!userId &&
    (listing.userId === userId ||
      !!(await prisma.reservation.findFirst({
        where: { listingId, userId },
        select: { id: true },
      })));
  return { pin: isExact ? listing.pin : roughPin(listing.pin), isExact };
};

// For the map on the home page, which is public: always the rough area
export const getRoughPins = async (ids: string[]) => {
  const listings = await prisma.listing.findMany({
    where: { id: { in: ids } },
    select: { id: true, pin: true },
  });
  return Object.fromEntries(
    listings
      .filter(({ pin }) => pin.length === 2)
      .map(({ id, pin }) => [id, roughPin(pin)])
  );
};

export default getPin;
