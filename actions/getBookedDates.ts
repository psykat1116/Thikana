import { DAY } from "@/libs/dates";
import prisma from "@/libs/prismadb";

// Days nobody can book, because of a guest or because the host closed them. Only
// the dates: listing pages are public, so no guest or price details.
const getBookedDates = async (listingId?: string) => {
  if (!listingId) return [];
  // A day more, as today starts later in some time zones
  const query = {
    where: { listingId, endDate: { gte: new Date(Date.now() - DAY) } },
    select: { startDate: true, endDate: true },
  };
  const [booked, blocked] = await Promise.all([
    prisma.reservation.findMany(query),
    prisma.blockedDate.findMany(query),
  ]);
  return [...booked, ...blocked];
};

export default getBookedDates;
