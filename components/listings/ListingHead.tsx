"use client";
import { useState } from "react";
import { User } from "@/types/User";
import { FiShare } from "react-icons/fi";

import { RatingSummary } from "@/types/Listing";
import ShareModal from "@/components/modals/ShareModal";
import HeartButton from "@/components/HeartButton";
import ListingPhotos from "@/components/listings/ListingPhotos";

interface ListingHeadProps {
  title: string;
  photos: string[];
  id: string;
  currentUser: User | null;
  details: string;
  rating?: RatingSummary;
}

const ListingHead: React.FC<ListingHeadProps> = ({
  title,
  photos,
  id,
  currentUser,
  details,
  rating,
}) => {
  const [isSharing, setIsSharing] = useState(false);

  return (
    <div className="flex flex-col-reverse gap-6 md:flex-col md:gap-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="min-w-0 break-words text-[26px] font-semibold leading-8 tracking-tight">
          {title}
        </h1>
        <div className="-mr-3 flex shrink-0">
          <button
            type="button"
            onClick={() => setIsSharing(true)}
            className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-medium underline hover:bg-surface"
          >
            <FiShare aria-hidden /> Share
          </button>
          <HeartButton withLabel listingId={id} currentUser={currentUser} />
        </div>
      </div>
      <ListingPhotos title={title} photos={photos} />
      {isSharing && (
        <ShareModal
          listingId={id}
          title={title}
          photo={photos[0]}
          details={details}
          rating={rating}
          onClose={() => setIsSharing(false)}
        />
      )}
    </div>
  );
};

export default ListingHead;
