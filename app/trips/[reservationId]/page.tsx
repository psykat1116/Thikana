import { Metadata } from "next";

import { site } from "@/constant/site";
import Empty from "@/components/Empty";
import getPin from "@/actions/getPin";
import getTrip from "@/actions/getTrip";
import TripClient from "@/components/TripClient";
import getCurrentUser from "@/actions/getCurrentUser";

export const metadata: Metadata = { title: `${site.name} | Your trip` };

const Page = async ({
  params,
}: {
  params: Promise<{ reservationId: string }>;
}) => {
  const { reservationId } = await params;
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return (
      <Empty
        title="Log in to see your trip"
        subtitle="You need an account for this page."
        action="login"
      />
    );
  }
  const trip = await getTrip(reservationId, currentUser.id);
  if (!trip) {
    return (
      <Empty
        title="Trip not found"
        subtitle="It may have been cancelled."
        action="explore"
      />
    );
  }
  const { pin } = await getPin(trip.listingId, currentUser.id);
  return <TripClient trip={trip} pin={pin} />;
};

export default Page;
