import { isId } from "@/libs/input";
import prisma from "@/libs/prismadb";
import { overlapping } from "@/libs/booking";
import { withRatings } from "@/libs/ratings";

export interface IListingParams {
  userId?: string;
  guestCount?: number;
  roomCount?: number;
  bathroomCount?: number;
  startDate?: string;
  endDate?: string;
  locationValue?: string;
  category?: string;
  minPrice?: string;
  maxPrice?: string;
  sort?: string;
}

// Filters come from the URL, so they can be anything; junk is ignored
const toNumber = (value: unknown) => {
  const number = Number(value);
  return number > 0 && number <= 2 ** 31 - 1 ? Math.floor(number) : undefined;
};

// The same filter twice in the URL arrives as a list
const single = (value: unknown) =>
  typeof value === "string" ? value : undefined;

const getListings = async (params: IListingParams) => {
  try {
    const {
      roomCount,
      guestCount,
      bathroomCount,
      startDate,
      endDate,
      sort,
    } = params;
    const category = single(params.category);
    const locationValue = single(params.locationValue);
    let query: any = {};
    if (isId(params.userId)) {
      query.userId = params.userId;
    }
    if (category) {
      query.category = category;
    }
    query.roomCount = { gte: toNumber(roomCount) };
    query.bathroomCount = { gte: toNumber(bathroomCount) };
    query.guestCount = { gte: toNumber(guestCount) };
    if (locationValue) {
      query.locationValue = locationValue;
    }
    query.price = {
      gte: toNumber(params.minPrice),
      lte: toNumber(params.maxPrice),
    };
    const start = new Date(startDate ?? "");
    const end = new Date(endDate ?? "");
    if (start < end) {
      query.reservations = { none: overlapping(start, end) };
      query.blockedDates = { none: overlapping(start, end) };
    }
    const listings = await prisma.listing.findMany({
      where: query,
      orderBy:
        sort === "price_asc"
          ? { price: "asc" }
          : sort === "price_desc"
            ? { price: "desc" }
            : { createdAt: "desc" },
    });
    const rated = await withRatings(listings);
    if (sort === "rating") {
      // Places without reviews come last, and more reviews win a tie
      rated.sort(
        (a, b) =>
          (b.rating?.average ?? 0) - (a.rating?.average ?? 0) ||
          (b.rating?.count ?? 0) - (a.rating?.count ?? 0)
      );
    }
    return rated;
  } catch (error: any) {
    throw new Error(error);
  }
};

export default getListings;
