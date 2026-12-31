import { Metadata } from "next";

import { site } from "@/constant/site";
import Empty from "@/components/Empty";
import getCurrentUser from "@/actions/getCurrentUser";
import getListingById from "@/actions/getListingById";
import getPin from "@/actions/getPin";
import getCoHosts from "@/actions/getCoHosts";
import getHostStats from "@/actions/getHostStats";
import getSimilarListings from "@/actions/getSimilarListings";
import getReviews from "@/actions/getReviews";
import { photosOf } from "@/libs/photos";
import { withRatings } from "@/libs/ratings";
import { previewOf } from "@/libs/share";
import getBookedDates from "@/actions/getBookedDates";
import ListingClient from "@/components/listings/ListingClient";

export async function generateMetadata({
  params,
}: {
  params: Promise<IParams>;
}): Promise<Metadata> {
  const { listingId } = await params;
  const listing = await getListingById({ listingId });
  if (!listing) {
    return {
      title: `${site.name} | Listing not found`,
      description: `Listing Not Found`,
    };
  }
  return previewOf({
    title: listing.title,
    description: listing.description,
    path: `/listing/${listing.id}`,
    photo: photosOf(listing)[0],
  });
}

interface IParams {
  listingId?: string;
}

const Page = async ({ params }: { params: Promise<IParams> }) => {
  const { listingId } = await params;
  const listing = await getListingById({ listingId });
  if (!listing)
    return (
      <Empty
        title="This place isn’t available"
        subtitle="It may have been removed by the host."
        action="explore"
      />
    );
  const currentUser = await getCurrentUser();
  const [
    [rated],
    reviews,
    hostStats,
    coHosts,
    similar,
    bookedDates,
    location,
  ] = await Promise.all([
    withRatings([listing]),
    getReviews(listing.id),
    getHostStats(listing.userId),
    getCoHosts(listing.userId),
    getSimilarListings(listing),
    getBookedDates(listingId),
    getPin(listing.id, currentUser?.id),
  ]);
  return (
    <ListingClient
      listing={rated}
      // Opening another place starts with fresh dates
      key={listing.id}
      reviews={reviews}
      hostStats={hostStats}
      coHosts={coHosts}
      similar={similar}
      location={location}
      currentUser={currentUser}
      bookedDates={bookedDates}
    />
  );
};

export default Page;
