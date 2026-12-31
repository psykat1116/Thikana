import Empty from "@/components/Empty";
import getCurrentUser from "@/actions/getCurrentUser";
import { getWishlist } from "@/actions/getWishlists";
import WishlistClient from "@/components/WishlistClient";

const Page = async ({ params }: { params: Promise<{ listId: string }> }) => {
  const { listId } = await params;
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return (
      <Empty
        title="Log in to see your wishlists"
        subtitle="You need an account for this page."
        action="login"
      />
    );
  }
  const found = await getWishlist({ id: listId, userId: currentUser.id });
  if (!found) {
    return (
      <Empty
        title="List not found"
        subtitle="It may have been deleted."
        action="explore"
      />
    );
  }
  const { list, listings } = found;
  return (
    <WishlistClient
      list={{ id: list.id, name: list.name, shareId: list.shareId }}
      listings={listings}
      currentUser={currentUser}
    />
  );
};

export default Page;
