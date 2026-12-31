import {
  Listing as DbListing,
  Reservation,
  Review,
} from "@prisma/client";

// What libs/prismadb.ts leaves out. actions/getPin.ts decides who sees the exact spot
export type Listing = Omit<DbListing, "pin" | "version">;

export interface ListingPin {
  pin: number[]; // Empty when the host hasn't placed one
  isExact: boolean;
}

export interface RatingSummary {
  average: number;
  count: number;
}

// Listings nobody has reviewed yet have no rating
export type RatedListing = Listing & { rating?: RatingSummary };

export type PublicReview = Pick<
  Review,
  | "id"
  | "rating"
  | "comment"
  | "createdAt"
  | "cleanliness"
  | "location"
  | "value"
  | "reply"
  | "repliedAt"
> & { user: { name: string | null; image: string | null } };

export type TripReservation = Reservation & {
  listing: Listing;
  review: Review | null;
};

export interface HostStats {
  listings: number;
  monthsHosting: number;
  rating?: RatingSummary;
}
