import { useState } from "react";
import { User } from "@/types/User";

import useFavourite from "@/hook/useFavourite";

interface HeartButtonProps {
  listingId: string;
  currentUser?: User | null;
  withLabel?: boolean;
}

const HeartButton: React.FC<HeartButtonProps> = ({
  listingId,
  currentUser,
  withLabel,
}) => {
  const { hasFavourite, toggleFavourite } = useFavourite({
    listingId,
    currentUser,
  });
  // Only a click makes it beat, not opening a page with saved places
  const [isClicked, setIsClicked] = useState(false);
  const icon = (
    <svg
      viewBox="0 0 32 32"
      aria-hidden
      className={`overflow-visible stroke-2 transition group-active/heart:scale-90 ${
        isClicked && hasFavourite ? "animate-heart" : ""
      } ${
        withLabel ? "size-4" : "size-6"
      } ${hasFavourite ? "fill-brand" : withLabel ? "fill-none" : "fill-black/50"} ${
        withLabel ? "stroke-ink stroke-3" : "stroke-white"
      }`}
    >
      <path d="M16 28c7-4.73 14-10 14-17a6.98 6.98 0 0 0-7-7c-1.8 0-3.58.68-4.95 2.05L16 8.1l-2.05-2.05a6.98 6.98 0 0 0-9.9 0A6.98 6.98 0 0 0 2 11c0 7 7 12.27 14 17z" />
    </svg>
  );
  return (
    <button
      type="button"
      onClick={(e) => {
        setIsClicked(true);
        toggleFavourite(e);
      }}
      aria-pressed={hasFavourite}
      aria-label={hasFavourite ? "Remove from wishlist" : "Save to wishlist"}
      className={`group/heart flex items-center justify-center ${
        withLabel
          ? "min-h-11 gap-2 rounded-lg px-3 text-sm font-medium underline hover:bg-surface"
          : "size-11 rounded-full"
      }`}
    >
      {icon}
      {withLabel && (hasFavourite ? "Saved" : "Save")}
    </button>
  );
};

export default HeartButton;
