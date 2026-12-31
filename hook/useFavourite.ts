"use client";
import axios from "axios";
import { User } from "@/types/User";
import { toast } from "react-hot-toast";
import { useRouter } from "next/navigation";
import { startTransition, useOptimistic } from "react";
import useLoginModal from "@/hook/useLoginModal";

interface IUseFavourite {
  listingId: string;
  currentUser?: User | null;
}

const useFavourite = ({ listingId, currentUser }: IUseFavourite) => {
  const router = useRouter();
  const { onOpen } = useLoginModal();

  // Shows the new state at once, and goes back if saving fails
  const [hasFavourite, setHasFavourite] = useOptimistic(
    !!currentUser?.favouriteIds.includes(listingId)
  );

  const toggleFavourite = (e: React.MouseEvent<HTMLElement>) => {
    e.stopPropagation();
    if (!currentUser) {
      onOpen();
      return;
    }
    startTransition(async () => {
      setHasFavourite(!hasFavourite);
      try {
        const url = `/api/favourites/${listingId}`;
        await (hasFavourite ? axios.delete(url) : axios.post(url));
        toast.success(hasFavourite ? "Removed from wishlist" : "Saved to wishlist");
        startTransition(() => router.refresh());
      } catch (error: any) {
        toast.error(error.response?.data?.error ?? error.message);
      }
    });
  };

  return { hasFavourite, toggleFavourite };
};

export default useFavourite;
