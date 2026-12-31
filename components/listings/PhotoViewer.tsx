"use client";
import Image from "next/image";
import { useState } from "react";
import { FiChevronLeft, FiChevronRight, FiX } from "react-icons/fi";

import useDialog from "@/hook/useDialog";

interface PhotoViewerProps {
  title: string;
  photos: string[];
  start: number;
  onClose: () => void;
}

const round =
  "flex size-12 items-center justify-center rounded-full bg-white/15 transition hover:bg-white/30 disabled:invisible focus-visible:outline-white";

const PhotoViewer: React.FC<PhotoViewerProps> = ({
  title,
  photos,
  start,
  onClose,
}) => {
  const [index, setIndex] = useState(start);
  const [from, setFrom] = useState(0); // The side the photo slides in from
  const [touchStart, setTouchStart] = useState(0);
  const { panel, onKeyDown } = useDialog<HTMLDivElement>(onClose);

  const move = (by: number) => {
    setFrom(by * 48);
    setIndex((value) => Math.min(Math.max(value + by, 0), photos.length - 1));
  };

  return (
    <div
      ref={panel}
      role="dialog"
      aria-modal
      aria-label={`Photos of ${title}`}
      tabIndex={-1}
      className="fixed inset-0 z-50 flex animate-fade flex-col bg-black text-white outline-hidden"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") move(-1);
        if (e.key === "ArrowRight") move(1);
        onKeyDown(e);
      }}
    >
      <header className="flex items-center justify-between p-4">
        <button
          type="button"
          aria-label="Close"
          className={round}
          onClick={onClose}
        >
          <FiX size={22} />
        </button>
        <p aria-live="polite" className="tabular-nums">
          {index + 1} / {photos.length}
        </p>
        <span className="size-12" />
      </header>
      <div
        className="relative min-h-0 flex-1"
        onTouchStart={(e) => setTouchStart(e.touches[0].clientX)}
        onTouchEnd={(e) => {
          const distance = e.changedTouches[0].clientX - touchStart;
          if (Math.abs(distance) > 40) move(distance > 0 ? -1 : 1);
        }}
      >
        {/* The photos on either side load early, so moving to them is instant */}
        {photos.map((photo, position) =>
          Math.abs(position - index) > 1 ? null : (
            <Image
              key={photo}
              src={photo}
              alt={`${title}, photo ${position + 1} of ${photos.length}`}
              aria-hidden={position !== index}
              fill
              loading="eager"
              sizes="100vw"
              style={{ "--from": `${from}px` } as React.CSSProperties}
              className={`object-contain md:px-20 ${
                position === index ? "animate-step" : "invisible"
              }`}
            />
          )
        )}
        <div className="pointer-events-none absolute inset-x-4 top-1/2 hidden -translate-y-1/2 justify-between *:pointer-events-auto md:flex">
          <button
            type="button"
            aria-label="Previous photo"
            className={round}
            disabled={index === 0}
            onClick={() => move(-1)}
          >
            <FiChevronLeft size={24} />
          </button>
          <button
            type="button"
            aria-label="Next photo"
            className={round}
            disabled={index === photos.length - 1}
            onClick={() => move(1)}
          >
            <FiChevronRight size={24} />
          </button>
        </div>
      </div>
      <div className="h-6 shrink-0 md:h-20" />
    </div>
  );
};

export default PhotoViewer;
