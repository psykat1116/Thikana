import { Metadata } from "next";

import { site } from "@/constant/site";
import Empty from "@/components/Empty";
import getTrip from "@/actions/getTrip";
import Receipt from "@/components/Receipt";
import getCurrentUser from "@/actions/getCurrentUser";

export const metadata: Metadata = { title: `${site.name} | Receipt` };

const Page = async ({
  params,
}: {
  params: Promise<{ reservationId: string }>;
}) => {
  const { reservationId } = await params;
  const currentUser = await getCurrentUser();
  const trip = currentUser && (await getTrip(reservationId, currentUser.id));
  if (!trip) {
    return (
      <Empty
        title="Receipt not found"
        subtitle="Only the guest who booked can see it."
        action={currentUser ? "explore" : "login"}
      />
    );
  }
  return (
    <Receipt trip={trip} guest={currentUser.name ?? currentUser.email ?? ""} />
  );
};

export default Page;
