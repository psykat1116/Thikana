"use client";
import Image from "next/image";
import { useState } from "react";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";

const arrow =
  "absolute top-1/2 z-1 flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 opacity-0 shadow-float transition group-hover:opacity-100 hover:bg-white";

// The arrows are a mouse shortcut: touch and keyboard users get every photo on
// the listing page, so they are not tab stops on each card
const CardPhotos = ({ photos }: { photos: string[] }) => {
  const [index, setIndex] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const photo = photos[index] ?? photos[0];

  return (
    <div className="relative aspect-square overflow-hidden rounded-card bg-neutral-200">
      <Image
        src={photo}
        alt=""
        fill
        sizes="(min-width: 1536px) 14vw, (min-width: 1280px) 20vw, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
        onLoad={() => setIsLoaded(true)}
        className={`object-cover transition duration-700 ease-smooth group-hover:scale-105 ${
          isLoaded ? "" : "scale-105 opacity-0"
        }`}
      />
      {index > 0 && (
        <button
          type="button"
          tabIndex={-1}
          aria-label="Previous photo"
          className={`${arrow} left-2`}
          onClick={() => setIndex(index - 1)}
        >
          <FiChevronLeft size={16} />
        </button>
      )}
      {index < photos.length - 1 && (
        <button
          type="button"
          tabIndex={-1}
          aria-label="Next photo"
          className={`${arrow} right-2`}
          onClick={() => setIndex(index + 1)}
        >
          <FiChevronRight size={16} />
        </button>
      )}
      {photos.length > 1 && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1 opacity-0 transition group-hover:opacity-100"
        >
          {photos.map((item, dot) => (
            <span
              key={item}
              className={`size-1.5 rounded-full shadow-sm ${
                photos[dot] === photo ? "bg-white" : "bg-white/60"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default CardPhotos;
