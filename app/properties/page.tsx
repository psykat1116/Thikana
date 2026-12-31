import Empty from "@/components/Empty";
import getListings from "@/actions/getListings";
import getCurrentUser from "@/actions/getCurrentUser";
import PropertyClient from "@/components/PropertyClient";

const Page = async () => {
  const currentUser = await getCurrentUser();
  if (!currentUser)
    return (
      <Empty title="Log in to see your listings" subtitle="You need an account for this page." action="login" />
    );
  const listings = await getListings({
    userId: currentUser.id,
  });
  if (listings.length === 0) {
    return (
      <Empty title="No listings yet" subtitle="Choose “Become a host” to list your first place." />
    );
  }
  return <PropertyClient currentUser={currentUser} listings={listings} />;
};

export default Page;
