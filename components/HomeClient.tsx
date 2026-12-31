"use client";
import { RatedListing } from "@/types/Listing";
import { User } from "@/types/User";
import { useState } from "react";
import dynamic from "next/dynamic";

import { plural } from "@/libs/format";
import useCountries from "@/hook/useCountries";
import Reveal from "@/components/Reveal";
import HostBanner from "@/components/HostBanner";
import ListingRow from "@/components/listings/ListingRow";
import ListingCard from "@/components/listings/ListingCard";
import ListingGrid from "@/components/listings/ListingGrid";

// Leaflet needs `window`, so the map can only be loaded in the browser
const SearchMap = dynamic(() => import("@/components/SearchMap"), {
  ssr: false,
  loading: () => <div className="shimmer h-full rounded-card" />,
});

interface HomeClientProps {
  listings: RatedListing[];
  currentUser: User | null;
  isFiltered: boolean;
  recent: RatedListing[];
  pins?: Record<string, number[]>; // Only when the map is shown
}

// A country needs this many places to get its own row
const ROW_MIN = 4;

const HomeClient: React.FC<HomeClientProps> = ({
  listings,
  currentUser,
  isFiltered,
  recent,
  pins,
}) => {
  const [hoveredId, setHoveredId] = useState("");
  const { getByValue } = useCountries();
  const card = (listing: RatedListing) => (
    <ListingCard key={listing.id} data={listing} currentUser={currentUser} />
  );

  if (pins) {
    return (
      <section className="gap-6 pt-6 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        {/* Phones show either the list or the map, never both */}
        <div className="hidden lg:block">
          <h1 className="mb-4 text-xl font-semibold tracking-tight">
            {plural(listings.length, "place")} to stay
          </h1>
          <div className="stagger grid grid-cols-2 gap-x-4 gap-y-8 xl:grid-cols-3">
            {listings.map((listing) => (
              <div
                key={listing.id}
                onMouseEnter={() => setHoveredId(listing.id)}
                onMouseLeave={() => setHoveredId("")}
              >
                {card(listing)}
              </div>
            ))}
          </div>
        </div>
        <div className="h-[calc(100dvh-17rem)] min-h-[420px] lg:sticky lg:top-26 lg:h-[calc(100dvh-8rem)]">
          <SearchMap listings={listings} pins={pins} hoveredId={hoveredId} />
        </div>
      </section>
    );
  }

  if (isFiltered) {
    return (
      <section className="pt-8">
        <h1 className="mb-4 text-xl font-semibold tracking-tight">
          {plural(listings.length, "place")} to stay
        </h1>
        <ListingGrid>{listings.map(card)}</ListingGrid>
      </section>
    );
  }

  const byCountry = new Map<string, RatedListing[]>();
  listings.forEach((listing) => {
    const group = byCountry.get(listing.locationValue) ?? [];
    byCountry.set(listing.locationValue, [...group, listing]);
  });
  const groups = [...byCountry];
  const rows = groups
    .filter(([, items]) => items.length >= ROW_MIN)
    .sort((a, b) => b[1].length - a[1].length);
  const rest = groups
    .filter(([, items]) => items.length < ROW_MIN)
    .flatMap(([, items]) => items);

  return (
    <div className="flex flex-col gap-12 pt-8">
      <h1 className="sr-only">Places to stay</h1>
      {recent.length > 0 && (
        <ListingRow title="Recently viewed">{recent.map(card)}</ListingRow>
      )}
      {rows.map(([country, items]) => (
        <Reveal key={country}>
          <ListingRow title={`Stay in ${getByValue(country)?.label ?? country}`}>
            {items.map(card)}
          </ListingRow>
        </Reveal>
      ))}
      {rest.length > 0 && (
        <Reveal>
          <h2 className="mb-4 text-xl font-semibold tracking-tight">
            {rows.length || recent.length ? "More places to stay" : "Places to stay"}
          </h2>
          <ListingGrid>{rest.map(card)}</ListingGrid>
        </Reveal>
      )}
      <Reveal>
        <HostBanner currentUser={currentUser} />
      </Reveal>
    </div>
  );
};

export default HomeClient;
