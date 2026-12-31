import Empty from "@/components/Empty";
import getWishlists from "@/actions/getWishlists";
import getFavourites from "@/actions/getFavourites";
import getCurrentUser from "@/actions/getCurrentUser";
import FavouriteClient from "@/components/FavouriteClient";

const Page = async () => {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return (
      <Empty title="Log in to see your wishlists" subtitle="You need an account for this page." action="login" />
    );
  }
  const [listings, lists] = await Promise.all([
    getFavourites(),
    getWishlists(currentUser.id),
  ]);
  if (listings.length === 0 && lists.length === 0) {
    return <Empty title="Nothing saved yet" subtitle="Tap the heart on any place to save it here." action="explore" />;
  }
  return (
    <FavouriteClient
      listings={listings}
      lists={lists}
      currentUser={currentUser}
    />
  );
};

export default Page;
