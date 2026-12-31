"use client";
import axios from "axios";
import { useState } from "react";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";

import Modal from "@/components/modals/Modal";
import { RatedListing } from "@/types/Listing";
import { WishlistSummary } from "@/types/Wishlist";

interface AddToListModalProps {
  listing: RatedListing;
  lists: WishlistSummary[];
  onClose: () => void;
}

const AddToListModal: React.FC<AddToListModalProps> = ({
  listing,
  lists,
  onClose,
}) => {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const before = lists
    .filter(({ listingIds }) => listingIds.includes(listing.id))
    .map(({ id }) => id);
  const [chosen, setChosen] = useState(before);

  const onSubmit = async () => {
    setIsLoading(true);
    const changed = lists.filter(
      ({ id }) => before.includes(id) !== chosen.includes(id)
    );
    try {
      await Promise.all(
        changed.map(({ id }) =>
          axios.patch(`/api/wishlists/${id}`, {
            listingId: listing.id,
            saved: chosen.includes(id),
          })
        )
      );
      if (changed.length) toast.success("Lists updated");
      onClose();
      router.refresh();
    } catch (error: any) {
      toast.error(error.response?.data?.error ?? error.message);
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen
      title="Add to a list"
      actionLabel="Done"
      disabled={isLoading}
      onClose={onClose}
      onSubmit={onSubmit}
      body={
        <fieldset>
          <legend className="mb-3 text-lg font-semibold">{listing.title}</legend>
          {lists.map(({ id, name }) => (
            <label
              key={id}
              className="flex min-h-12 cursor-pointer items-center justify-between gap-4"
            >
              <span className="min-w-0 break-words">{name}</span>
              <input
                type="checkbox"
                checked={chosen.includes(id)}
                onChange={(event) =>
                  setChosen(
                    event.target.checked
                      ? [...chosen, id]
                      : chosen.filter((item) => item !== id)
                  )
                }
                className="size-5 shrink-0 accent-ink"
              />
            </label>
          ))}
        </fieldset>
      }
    />
  );
};

export default AddToListModal;
