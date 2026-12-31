import prisma from "@/libs/prismadb";
import { DAY, dayNumber } from "@/libs/dates";
import { withRatings } from "@/libs/ratings";

const MONTHS = 12;
const OCCUPANCY_DAYS = 90;
const UPCOMING = 6;

const monthKey = (day: number) => new Date(day * DAY).toISOString().slice(0, 7);

// Everything on the host's dashboard. A stay counts in the month it starts.
const getDashboard = async (userId: string) => {
  const [places, stays] = await Promise.all([
    prisma.listing.findMany({ where: { userId }, orderBy: { createdAt: "desc" } }),
    prisma.reservation.findMany({
      where: { listing: { userId } },
      select: {
        id: true,
        listingId: true,
        startDate: true,
        endDate: true,
        totalPrice: true,
        user: { select: { name: true, image: true } },
      },
      orderBy: { startDate: "asc" },
    }),
  ]);
  const today = dayNumber(new Date());
  const all = stays.map((stay) => ({
    ...stay,
    first: dayNumber(stay.startDate),
    last: dayNumber(stay.endDate),
  }));

  const now = new Date();
  const months = Array.from({ length: MONTHS }, (_, index) => {
    const date = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - MONTHS + 1 + index, 1)
    );
    return { month: date.toISOString().slice(0, 7), earned: 0, stays: 0 };
  });
  const byMonth = new Map(months.map((entry) => [entry.month, entry]));
  const byPlace = new Map<string, { earned: number; stays: number }>();
  for (const { first, totalPrice, listingId } of all) {
    const month = byMonth.get(monthKey(first));
    if (first > today || !month) continue;
    month.earned += totalPrice;
    month.stays += 1;
    const place = byPlace.get(listingId) ?? { earned: 0, stays: 0 };
    place.earned += totalPrice;
    place.stays += 1;
    byPlace.set(listingId, place);
  }

  const from = today - OCCUPANCY_DAYS;
  const bookedNights = all.reduce(
    (sum, { first, last }) =>
      sum + Math.max(0, Math.min(last, today) - Math.max(first, from)),
    0
  );
  const titles = new Map(places.map(({ id, title }) => [id, title]));
  const rated = await withRatings(places);
  const reviews = rated.flatMap(({ rating }) => rating ?? []);
  const reviewCount = reviews.reduce((sum, { count }) => sum + count, 0);
  const upcoming = all.filter(({ last }) => last >= today);

  return {
    months,
    earned: months.reduce((sum, { earned }) => sum + earned, 0),
    ahead: all
      .filter(({ first }) => first > today)
      .reduce((sum, { totalPrice }) => sum + totalPrice, 0),
    occupancy: places.length
      ? bookedNights / (OCCUPANCY_DAYS * places.length)
      : 0,
    rating: reviewCount
      ? {
          count: reviewCount,
          average:
            reviews.reduce((sum, r) => sum + r.average * r.count, 0) /
            reviewCount,
        }
      : undefined,
    upcomingCount: upcoming.length,
    upcoming: upcoming
      .slice(0, UPCOMING)
      .map(({ id, listingId, startDate, endDate, user }) => ({
        id,
        startDate,
        endDate,
        guest: user,
        listingId,
        title: titles.get(listingId) ?? "",
      })),
    places: rated
      .map(({ id, title, rating }) => ({
        id,
        title,
        rating,
        ...(byPlace.get(id) ?? { earned: 0, stays: 0 }),
      }))
      .sort((a, b) => b.earned - a.earned),
  };
};

export type Dashboard = Awaited<ReturnType<typeof getDashboard>>;

export default getDashboard;
