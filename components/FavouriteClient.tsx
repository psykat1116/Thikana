"use client";
import axios from "axios";
import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { FiHeart, FiPlus } from "react-icons/fi";

import { User } from "@/types/User";
import { plural } from "@/libs/format";
import Button from "@/components/Button";
import Heading from "@/components/Heading";
import Container from "@/components/Container";
import { RatedListing } from "@/types/Listing";
import { WishlistSummary } from "@/types/Wishlist";
import ListNameModal from "@/components/modals/ListNameModal";
import ListingCard from "@/components/listings/ListingCard";
import AddToListModal from "@/components/modals/AddToListModal";
import ListingGrid, { gridClass } from "@/components/listings/ListingGrid";

interface FavouriteClientProps {
  currentUser?: User | null;
  listings: RatedListing[];
  lists: WishlistSummary[];
}

// The first photo fills the left half, up to two more share the right one
const Covers = ({ photos }: { photos: string[] }) => (
  <span className="relative grid aspect-square grid-cols-2 grid-rows-2 gap-0.5 overflow-hidden rounded-card bg-neutral-100">
    {photos.length === 0 && (
      <FiHeart
        size={32}
        aria-hidden
        className="absolute inset-0 m-auto text-neutral-400"
      />
    )}
    {photos.map((photo, index) => (
      <span
        key={photo}
        className={`relative overflow-hidden ${
          index === 0 ? "row-span-2" : photos.length === 2 ? "row-span-2" : ""
        } ${photos.length === 1 ? "col-span-2" : ""}`}
      >
        <Image
          src={photo}
          alt=""
          fill
          sizes="(min-width: 1024px) 20vw, 50vw"
          className="object-cover transition duration-700 ease-smooth group-hover:scale-105"
        />
      </span>
    ))}
  </span>
);

const FavouriteClient: React.FC<FavouriteClientProps> = ({
  currentUser,
  listings,
  lists,
}) => {
  const router = useRouter();
  const [isCreating, setIsCreating] = useState(false);
  const [adding, setAdding] = useState<RatedListing | null>(null);

  return (
    <Container>
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 pt-10">
        <Heading
          as="h1"
          title="Wishlists"
          subtitle="Places you have saved."
        />
        <div className="w-36">
          <Button
            small
            outline
            label="New list"
            onClick={() => setIsCreating(true)}
          />
        </div>
      </div>
      {lists.length > 0 && (
        <ul className={`${gridClass} mb-12`}>
          {lists.map(({ id, name, listingIds, covers, shareId }) => (
            <li key={id}>
              <Link href={`/favourites/${id}`} className="group block">
                <Covers photos={covers} />
                <span className="mt-2.5 block truncate px-1 text-sm font-semibold">
                  {name}
                </span>
                <span className="block px-1 text-sm text-muted">
                  {plural(listingIds.length, "place")}
                  {shareId && " · Shared"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {listings.length > 0 ? (
        <>
          {lists.length > 0 && (
            <h2 className="mb-4 text-xl font-semibold tracking-tight">
              Everything you saved
            </h2>
          )}
          <ListingGrid>
            {listings.map((item) => (
              <ListingCard key={item.id} data={item} currentUser={currentUser}>
                {lists.length > 0 && (
                  <Button
                    small
                    outline
                    label="Add to a list"
                    onClick={() => setAdding(item)}
                  />
                )}
              </ListingCard>
            ))}
          </ListingGrid>
        </>
      ) : (
        <p className="flex items-center gap-2 text-muted">
          <FiPlus aria-hidden /> Tap the heart on any place to save it here.
        </p>
      )}
      {isCreating && (
        <ListNameModal
          title="New list"
          actionLabel="Create"
          onClose={() => setIsCreating(false)}
          onSave={async (name) => {
            await axios.post("/api/wishlists", { name });
            router.refresh();
          }}
        />
      )}
      {adding && (
        <AddToListModal
          listing={adding}
          lists={lists}
          onClose={() => setAdding(null)}
        />
      )}
    </Container>
  );
};

export default FavouriteClient;
