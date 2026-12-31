"use client";
import L from "leaflet";
import Link from "next/link";
import Image from "next/image";
import { FiX } from "react-icons/fi";
import { useEffect, useMemo, useState } from "react";
import { MapContainer, Marker, TileLayer, useMap } from "react-leaflet";

import Rating from "@/components/Rating";
import { photosOf } from "@/libs/photos";
import { formatPrice } from "@/libs/format";
import { RatedListing } from "@/types/Listing";

import "leaflet/dist/leaflet.css";

interface SearchMapProps {
  listings: RatedListing[];
  pins: Record<string, number[]>;
  hoveredId: string; // The card the mouse is on in the list
}

const TAG_HEIGHT = 34;

// Only our own numbers go in here, never text from a host
const priceTag = (price: number, isActive: boolean, row: number) =>
  L.divIcon({
    className: "",
    iconSize: [0, 0],
    // Places in the same rough area would cover each other, so they stack up
    iconAnchor: [0, row * TAG_HEIGHT],
    html: `<span class="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-semibold shadow-float transition-colors ${
      isActive ? "bg-ink text-white" : "bg-white text-ink"
    }">${formatPrice(price)}</span>`,
  });

const FitAll = ({ points }: { points: number[][] }) => {
  const map = useMap();
  const key = JSON.stringify(points);
  // Only when the places change, so moving the map around is never undone
  useEffect(() => {
    const all = JSON.parse(key) as [number, number][];
    if (all.length) map.fitBounds(all, { padding: [60, 60], maxZoom: 12 });
  }, [map, key]);
  return null;
};

const SearchMap: React.FC<SearchMapProps> = ({ listings, pins, hoveredId }) => {
  const [selectedId, setSelectedId] = useState("");
  const places = useMemo(() => {
    const count: Record<string, number> = {};
    return listings
      .filter(({ id }) => pins[id])
      .map((listing) => {
        const pin = pins[listing.id];
        const row = count[pin.join()] ?? 0;
        count[pin.join()] = row + 1;
        return { listing, pin, row };
      });
  }, [listings, pins]);
  const selected = places.find(({ listing }) => listing.id === selectedId);
  const missing = listings.length - places.length;

  return (
    <div className="relative isolate h-full overflow-hidden rounded-card">
      <MapContainer
        center={[20, 0]}
        zoom={2}
        minZoom={2}
        worldCopyJump
        className="h-full"
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />
        <FitAll points={places.map(({ pin }) => pin)} />
        {places.map(({ listing, pin, row }) => {
          const isActive = [selectedId, hoveredId].includes(listing.id);
          return (
            <Marker
              key={listing.id}
              position={[pin[0], pin[1]]}
              icon={priceTag(listing.price, isActive, row)}
              zIndexOffset={isActive ? 1000 : 0}
              alt={`${listing.title}, ${formatPrice(listing.price)} per night`}
              title={listing.title}
              eventHandlers={{
                click: () => setSelectedId(listing.id),
                keydown: ({ originalEvent }) => {
                  if (originalEvent.key === "Enter") setSelectedId(listing.id);
                },
              }}
            />
          );
        })}
      </MapContainer>
      {missing > 0 && (
        <p className="absolute right-3 top-3 z-1 rounded-full bg-white px-3 py-1.5 text-xs shadow-float">
          {missing} without a map location
        </p>
      )}
      {selected && (
        <div className="absolute inset-x-4 bottom-20 z-1 mx-auto max-w-sm animate-pop rounded-card bg-white shadow-panel lg:bottom-auto lg:top-4">
          <Link
            href={`/listing/${selected.listing.id}`}
            className="flex gap-4 rounded-card p-3"
          >
            <span className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-neutral-200">
              <Image
                src={photosOf(selected.listing)[0]}
                alt=""
                fill
                sizes="96px"
                className="object-cover"
              />
            </span>
            <span className="min-w-0 flex-1 self-center pr-8 text-sm">
              <span className="line-clamp-2 font-semibold">
                {selected.listing.title}
              </span>
              <span className="mt-1 block">
                <b className="font-semibold">
                  {formatPrice(selected.listing.price)}
                </b>{" "}
                per night
              </span>
              <Rating rating={selected.listing.rating} withCount />
            </span>
          </Link>
          <button
            type="button"
            aria-label="Close"
            onClick={() => setSelectedId("")}
            className="absolute right-1 top-1 flex size-11 items-center justify-center rounded-full transition hover:bg-surface"
          >
            <FiX size={18} />
          </button>
        </div>
      )}
    </div>
  );
};

export default SearchMap;
