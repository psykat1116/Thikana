import prisma from "@/libs/prismadb";
import Empty from "@/components/Empty";
import getCurrentUser from "@/actions/getCurrentUser";
import AvailabilityClient from "@/components/AvailabilityClient";

const Page = async ({ params }: { params: Promise<{ listingId: string }> }) => {
  const { listingId } = await params;
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return (
      <Empty
        title="Log in to see your calendar"
        subtitle="You need an account for this page."
        action="login"
      />
    );
  }
  const listing = /^[a-f\d]{24}$/i.test(listingId)
    ? await prisma.listing.findFirst({
        where: { id: listingId, userId: currentUser.id },
        select: { id: true, title: true },
      })
    : null;
  if (!listing) {
    return (
      <Empty
        title="Listing not found"
        subtitle="You can only change places that you host."
        action="explore"
      />
    );
  }
  const query = {
    where: { listingId, endDate: { gte: new Date() } },
    select: { id: true, startDate: true, endDate: true },
    orderBy: { startDate: "asc" as const },
  };
  const [booked, blocked] = await Promise.all([
    prisma.reservation.findMany(query),
    prisma.blockedDate.findMany(query),
  ]);
  return (
    <AvailabilityClient listing={listing} booked={booked} blocked={blocked} />
  );
};

export default Page;
