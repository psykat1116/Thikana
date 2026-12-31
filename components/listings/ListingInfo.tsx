"use client";
import { format } from "date-fns";

import { Host } from "@/types/User";
import { plural } from "@/libs/format";
import Map from "@/components/LazyMap";
import Avatar from "@/components/Avatar";
import Reveal from "@/components/Reveal";
import Rating from "@/components/Rating";
import { placeName } from "@/libs/places";
import { ListingPin, RatedListing } from "@/types/Listing";
import useCountries from "@/hook/useCountries";
import { CategorieList } from "@/constant/CategorieList";
import ListingCategory from "@/components/listings/ListingCategory";
import ListingAmenities from "@/components/listings/ListingAmenities";
import ListingHighlights from "@/components/listings/ListingHighlights";
import ListingDescription from "@/components/listings/ListingDescription";

interface ListingInfoProps {
  listing: RatedListing & { user: Host };
  location: ListingPin;
  children: React.ReactNode; // The dates, between the amenities and the map
}

const ListingInfo: React.FC<ListingInfoProps> = ({
  listing,
  location,
  children,
}) => {
  const { getByValue } = useCountries();
  const { user, rating, amenities, neighbourhood } = listing;
  const country = getByValue(listing.locationValue);
  const { pin, isExact } = location;
  const hasPin = pin.length === 2;
  let mapNote = "The host hasn’t marked the exact location yet.";
  if (hasPin) {
    mapNote = isExact
      ? "Only the host and guests with a booking see this exact spot."
      : "This is the rough area. You’ll see the exact location after you book.";
  }
  const place = placeName(listing.city, country?.label);
  const category = CategorieList.find(({ label }) => label === listing.category);

  return (
    <div className="min-w-0 divide-y divide-line *:py-8 *:first:pt-0">
      <section>
        <h2 className="text-[22px] font-semibold tracking-tight">
          Place to stay in {place}
        </h2>
        <p className="mt-1">
          {[
            plural(listing.guestCount, "guest"),
            plural(listing.roomCount, "room"),
            listing.beds && plural(listing.beds, "bed"),
            plural(listing.bathroomCount, "bathroom"),
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        {rating && (
          <a href="#reviews" className="mt-1 inline-block font-medium underline">
            <Rating rating={rating} withCount />
          </a>
        )}
      </section>
      <section className="flex items-center gap-5">
        <Avatar src={user.image} name={user.name} size={44} />
        <div>
          <h2 className="font-semibold">Hosted by {user.name}</h2>
          <p className="text-sm text-muted" suppressHydrationWarning>
            Joined in {format(new Date(user.createdAt), "MMMM yyyy")}
          </p>
        </div>
      </section>
      <Reveal>
        <ListingHighlights listing={listing} />
      </Reveal>
      <Reveal>
        <h2 className="mb-4 text-[22px] font-semibold tracking-tight">
          About this place
        </h2>
        <ListingDescription text={listing.description} />
      </Reveal>
      {category && (
        <section>
          <ListingCategory
            icon={category.icon}
            label={category.label}
            description={category.description}
          />
        </section>
      )}
      {amenities.length > 0 && (
        <Reveal>
          <ListingAmenities amenities={amenities} />
        </Reveal>
      )}
      <Reveal>{children}</Reveal>
      <Reveal>
        <h2 className="text-[22px] font-semibold tracking-tight">
          Where you’ll be
        </h2>
        <p className="mb-5 mt-1 text-muted">
          {[place, country?.region].filter(Boolean).join(", ")}
        </p>
        <Map
          center={hasPin ? pin : country?.latlng}
          zoom={hasPin ? (isExact ? 15 : 13) : 4}
          pin={pin}
          isArea={!isExact}
        />
        <p className="mt-3 text-sm text-muted">{mapNote}</p>
        {neighbourhood && (
          <div className="mt-6">
            <h3 className="mb-2 font-semibold">The neighbourhood</h3>
            <ListingDescription text={neighbourhood} />
          </div>
        )}
      </Reveal>
    </div>
  );
};

export default ListingInfo;
