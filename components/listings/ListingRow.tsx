"use client";
import { useRef } from "react";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";

interface ListingRowProps {
  title: string;
  children: React.ReactNode;
}

const arrow =
  "flex size-9 items-center justify-center rounded-full bg-neutral-100 transition hover:bg-neutral-200";

const ListingRow: React.FC<ListingRowProps> = ({ title, children }) => {
  const track = useRef<HTMLDivElement>(null);
  const scroll = (direction: 1 | -1) =>
    track.current?.scrollBy({
      left: direction * track.current.clientWidth * 0.8,
      behavior: "smooth",
    });

  return (
    <section>
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        <div className="hidden gap-2 md:flex">
          <button
            type="button"
            className={arrow}
            aria-label={`Previous: ${title}`}
            onClick={() => scroll(-1)}
          >
            <FiChevronLeft size={18} />
          </button>
          <button
            type="button"
            className={arrow}
            aria-label={`Next: ${title}`}
            onClick={() => scroll(1)}
          >
            <FiChevronRight size={18} />
          </button>
        </div>
      </div>
      <div
        ref={track}
        className="stagger no-scrollbar -mx-6 grid snap-x scroll-px-6 auto-cols-[44%] grid-flow-col gap-3 overflow-x-auto px-6 sm:auto-cols-[30%] md:mx-0 md:scroll-px-0 md:px-0 lg:auto-cols-[calc((100%-3*0.75rem)/4)] xl:auto-cols-[calc((100%-4*0.75rem)/5)] 2xl:auto-cols-[calc((100%-6*0.75rem)/7)] *:snap-start"
      >
        {children}
      </div>
    </section>
  );
};

export default ListingRow;
