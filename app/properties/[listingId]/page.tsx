import Empty from "@/components/Empty";
import getPin from "@/actions/getPin";
import getCurrentUser from "@/actions/getCurrentUser";
import getListingById from "@/actions/getListingById";
import EditListingClient from "@/components/EditListingClient";

const Page = async ({ params }: { params: Promise<{ listingId: string }> }) => {
  const { listingId } = await params;
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return (
      <Empty
        title="Log in to edit your listing"
        subtitle="You need an account for this page."
        action="login"
      />
    );
  }
  const listing = /^[a-f\d]{24}$/i.test(listingId)
    ? await getListingById({ listingId })
    : null;
  if (listing?.userId !== currentUser.id) {
    return (
      <Empty
        title="Listing not found"
        subtitle="You can only edit places that you host."
        action="explore"
      />
    );
  }
  const { pin } = await getPin(listing.id, currentUser.id);
  return <EditListingClient listing={listing} pin={pin} />;
};

export default Page;
