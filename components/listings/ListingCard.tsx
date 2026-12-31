"use client";
import Link from "next/link";
import { format } from "date-fns";
import { Reservation } from "@prisma/client";
import { User } from "@/types/User";

import Button from "@/components/Button";
import Rating from "@/components/Rating";
import { localDay } from "@/libs/dates";
import { placeName } from "@/libs/places";
import { photosOf } from "@/libs/photos";
import { Listing, RatedListing } from "@/types/Listing";
import { formatPrice } from "@/libs/format";
import useCountries from "@/hook/useCountries";
import HeartButton from "@/components/HeartButton";
import CardPhotos from "@/components/listings/CardPhotos";

interface ListingCardProps {
  data: RatedListing;
  href?: string; // Where the card leads, if not to the place itself
  reservation?: Reservation & { listing: Listing };
  onAction?: (id: string) => void;
  disabled?: boolean;
  actionLabel?: string;
  actionId?: string;
  currentUser?: User | null;
  children?: React.ReactNode; // More buttons, above the action
}

const ListingCard: React.FC<ListingCardProps> = ({
  data,
  href = `/listing/${data.id}`,
  reservation,
  onAction,
  disabled,
  actionId = "",
  actionLabel,
  currentUser,
  children,
}) => {
  const { getByValue } = useCountries();
  const location = getByValue(data.locationValue);

  return (
    <article className="flex min-w-0 flex-col gap-3">
      <div className="group relative">
        <CardPhotos photos={photosOf(data)} />
        <div className="mt-2.5 px-1 text-sm leading-5">
          <h3 className="truncate font-semibold">
            {/* The link covers the whole card; the heart sits above it */}
            <Link
              href={href}
              className="after:absolute after:inset-0 after:rounded-card"
            >
              {data.title}
            </Link>
          </h3>
          <p className="truncate text-muted">
            {placeName(data.city, location?.label)} · {data.category}
          </p>
          {reservation ? (
            <>
              <p className="text-muted" suppressHydrationWarning>
                {format(localDay(reservation.startDate), "d MMM")} –{" "}
                {format(localDay(reservation.endDate), "d MMM yyyy")}
              </p>
              <p>
                <span className="font-semibold">
                  {formatPrice(reservation.totalPrice)}
                </span>{" "}
                total
              </p>
            </>
          ) : (
            <p className="flex justify-between gap-2 text-muted">
              <span className="truncate">
                <span className="font-semibold text-ink">
                  {formatPrice(data.price)}
                </span>{" "}
                per night
              </span>
              <span className="text-ink">
                <Rating rating={data.rating} />
              </span>
            </p>
          )}
        </div>
        <div className="absolute right-1 top-1 z-1">
          <HeartButton listingId={data.id} currentUser={currentUser} />
        </div>
      </div>
      {children}
      {onAction && actionLabel && (
        <Button
          outline
          small
          disabled={disabled}
          label={actionLabel}
          onClick={() => onAction(actionId)}
        />
      )}
    </article>
  );
};

export default ListingCard;
