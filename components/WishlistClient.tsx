"use client";
import axios from "axios";
import Link from "next/link";
import { useState } from "react";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";

import { User } from "@/types/User";
import { copyText } from "@/libs/copy";
import { plural } from "@/libs/format";
import Button from "@/components/Button";
import Heading from "@/components/Heading";
import Modal from "@/components/modals/Modal";
import Container from "@/components/Container";
import { RatedListing } from "@/types/Listing";
import ListNameModal from "@/components/modals/ListNameModal";
import ListingCard from "@/components/listings/ListingCard";
import ListingGrid from "@/components/listings/ListingGrid";

interface WishlistClientProps {
  list: { id: string; name: string; shareId: string | null };
  listings: RatedListing[];
  currentUser: User;
}

const WishlistClient: React.FC<WishlistClientProps> = ({
  list,
  listings,
  currentUser,
}) => {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [open, setOpen] = useState<"rename" | "delete" | null>(null);
  const url = `/api/wishlists/${list.id}`;

  const run = async (work: () => Promise<unknown>) => {
    setIsLoading(true);
    try {
      await work();
    } catch (error: any) {
      toast.error(error.response?.data?.error ?? error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const share = () =>
    run(async () => {
      const { data } = await axios.patch(url, { shared: true });
      await copyText(`${window.location.origin}/wishlists/${data.shareId}`);
      toast.success("Link copied. Anyone with it can see this list.");
      router.refresh();
    });

  const buttons: [string, () => void][] = [
    [list.shareId ? "Copy link" : "Share", share],
    ...(list.shareId
      ? ([
          [
            "Stop sharing",
            () =>
              run(async () => {
                await axios.patch(url, { shared: false });
                toast.success("The link no longer works");
                router.refresh();
              }),
          ],
        ] as [string, () => void][])
      : []),
    ["Rename", () => setOpen("rename")],
    ["Delete", () => setOpen("delete")],
  ];

  return (
    <Container>
      <div className="pb-6 pt-10">
        <Link
          href="/favourites"
          className="inline-flex min-h-11 items-center text-sm font-semibold underline"
        >
          All wishlists
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <Heading
            as="h1"
            title={list.name}
            subtitle={plural(listings.length, "place")}
          />
          <div className="flex flex-wrap gap-2">
            {buttons.map(([label, onClick]) => (
              <span key={label} className="w-28">
                <Button
                  small
                  outline
                  label={label}
                  disabled={isLoading}
                  onClick={onClick}
                />
              </span>
            ))}
          </div>
        </div>
      </div>
      {listings.length === 0 && (
        <p className="text-muted">
          Nothing here yet. Choose “Add to a list” on a place you saved.
        </p>
      )}
      <ListingGrid>
        {listings.map((listing) => (
          <ListingCard
            key={listing.id}
            data={listing}
            currentUser={currentUser}
            disabled={isLoading}
            actionId={listing.id}
            actionLabel="Remove from list"
            onAction={(listingId) =>
              run(async () => {
                await axios.patch(url, { listingId, saved: false });
                router.refresh();
              })
            }
          />
        ))}
      </ListingGrid>
      {open === "rename" && (
        <ListNameModal
          title="Rename list"
          actionLabel="Save"
          initialName={list.name}
          onClose={() => setOpen(null)}
          onSave={async (name) => {
            await axios.patch(url, { name });
            router.refresh();
          }}
        />
      )}
      {open === "delete" && (
        <Modal
          isOpen
          title="Delete list"
          actionLabel="Delete"
          secondaryLabel="Keep it"
          secondaryAction={() => setOpen(null)}
          disabled={isLoading}
          onClose={() => setOpen(null)}
          onSubmit={() =>
            run(async () => {
              await axios.delete(url);
              toast.success("List deleted");
              router.push("/favourites");
            })
          }
          body={
            <div>
              <p className="text-lg font-semibold">Delete “{list.name}”?</p>
              <p className="mt-2 text-muted">
                The places in it stay saved in your wishlists.
              </p>
            </div>
          }
        />
      )}
    </Container>
  );
};

export default WishlistClient;
