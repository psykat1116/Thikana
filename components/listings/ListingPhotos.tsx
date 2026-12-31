"use client";
import Image from "next/image";
import { useState } from "react";
import { FiGrid } from "react-icons/fi";

import PhotoViewer from "@/components/listings/PhotoViewer";

interface ListingPhotosProps {
  title: string;
  photos: string[];
}

const ON_PAGE = 5;

// Where each photo goes in the 4 × 2 desktop grid. Phones show a swipe strip.
const cell = (index: number, count: number) => {
  if (index >= ON_PAGE) return "md:hidden";
  if (count === 1) return "md:col-span-4 md:row-span-2";
  if (index === 0 || count === 2) return "md:col-span-2 md:row-span-2";
  const isWide = count === 3 || (count === 4 && index === 1);
  return isWide ? "md:col-span-2" : "";
};

const ListingPhotos: React.FC<ListingPhotosProps> = ({ title, photos }) => {
  const [open, setOpen] = useState<number>();
  const [current, setCurrent] = useState(0);
  const count = photos.length;

  return (
    <div className="relative -mx-6 md:mx-0">
      <div
        onScroll={(e) => {
          const { scrollLeft, clientWidth } = e.currentTarget;
          setCurrent(Math.round(scrollLeft / clientWidth));
        }}
        className="no-scrollbar flex h-[45vh] snap-x snap-mandatory overflow-x-auto bg-neutral-200 md:grid md:h-[min(60vh,560px)] md:grid-cols-4 md:grid-rows-2 md:gap-2 md:overflow-hidden md:rounded-card md:bg-white"
      >
        {photos.map((photo, index) => (
          <button
            key={photo}
            type="button"
            aria-label={`Open photo ${index + 1} of ${count}`}
            onClick={() => setOpen(index)}
            className={`group relative w-full shrink-0 snap-center overflow-hidden bg-neutral-200 -outline-offset-4 md:w-auto ${cell(
              index,
              count
            )}`}
          >
            <Image
              alt={index === 0 ? title : ""}
              src={photo}
              fill
              preload={index === 0}
              sizes={
                count === 1
                  ? "(min-width: 1200px) 1120px, 100vw"
                  : "(min-width: 1200px) 560px, (min-width: 768px) 50vw, 100vw"
              }
              className="object-cover transition group-hover:brightness-90"
            />
          </button>
        ))}
      </div>
      {count > 1 && (
        <>
          <span className="pointer-events-none absolute bottom-4 right-6 rounded-md bg-black/65 px-2.5 py-1 text-xs font-medium tabular-nums text-white md:hidden">
            {current + 1} / {count}
          </span>
          <button
            type="button"
            onClick={() => setOpen(0)}
            className="absolute bottom-5 right-5 hidden min-h-9 items-center gap-2 rounded-lg border border-ink bg-white px-4 text-sm font-medium transition hover:bg-surface md:flex"
          >
            <FiGrid aria-hidden /> Show all {count} photos
          </button>
        </>
      )}
      {open !== undefined && (
        <PhotoViewer
          title={title}
          photos={photos}
          start={open}
          onClose={() => setOpen(undefined)}
        />
      )}
    </div>
  );
};

export default ListingPhotos;
