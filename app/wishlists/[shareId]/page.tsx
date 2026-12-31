import { Metadata } from "next";

import { site } from "@/constant/site";
import { plural } from "@/libs/format";
import { photosOf } from "@/libs/photos";
import { previewOf } from "@/libs/share";
import Empty from "@/components/Empty";
import Heading from "@/components/Heading";
import Container from "@/components/Container";
import getCurrentUser from "@/actions/getCurrentUser";
import { getWishlist } from "@/actions/getWishlists";
import ListingCard from "@/components/listings/ListingCard";
import ListingGrid from "@/components/listings/ListingGrid";

interface PageProps {
  params: Promise<{ shareId: string }>;
}

const ownerLine = (name: string | null) => {
  const firstName = name?.trim().split(" ")[0];
  return firstName ? `A wishlist by ${firstName}` : "A shared wishlist";
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { shareId } = await params;
  const found = await getWishlist({ shareId });
  // Only people with the link should find it
  const robots = { index: false };
  if (!found) return { title: `${site.name} | Shared wishlist`, robots };
  const { list, listings } = found;
  return {
    ...previewOf({
      title: list.name,
      description: `${ownerLine(list.user.name)} with ${plural(listings.length, "place")}.`,
      path: `/wishlists/${shareId}`,
      photo: listings[0] && photosOf(listings[0])[0],
    }),
    robots,
  };
}

const Page = async ({ params }: PageProps) => {
  const { shareId } = await params;
  const [found, currentUser] = await Promise.all([
    getWishlist({ shareId }),
    getCurrentUser(),
  ]);
  if (!found) {
    return (
      <Empty
        title="This list isn’t shared"
        subtitle="The owner may have stopped sharing it."
        action="explore"
      />
    );
  }
  return (
    <Container>
      <div className="pb-6 pt-10">
        <Heading
          as="h1"
          title={found.list.name}
          subtitle={ownerLine(found.list.user.name)}
        />
      </div>
      {found.listings.length === 0 && (
        <p className="text-muted">There are no places in this list yet.</p>
      )}
      <ListingGrid>
        {found.listings.map((listing) => (
          <ListingCard
            key={listing.id}
            data={listing}
            currentUser={currentUser}
          />
        ))}
      </ListingGrid>
    </Container>
  );
};

export default Page;
