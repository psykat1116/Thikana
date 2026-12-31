"use client";
import { format } from "date-fns";
import { FiSearch } from "react-icons/fi";
import { useSearchParams } from "next/navigation";

import useCountries from "@/hook/useCountries";
import { parseDay, plural } from "@/libs/format";
import useSearchModal from "@/hook/useSearchModal";

interface SearchProps {
  onExpand: () => void;
}

// The small search pill: opens the full search bar on desktop and a sheet on mobile
const Search: React.FC<SearchProps> = ({ onExpand }) => {
  const { onOpen } = useSearchModal();
  const params = useSearchParams();
  const { getByValue } = useCountries();
  const start = parseDay(params?.get("startDate"));
  const end = parseDay(params?.get("endDate"));
  const guests = Number(params?.get("guestCount")) || 0;

  const where = getByValue(params?.get("locationValue") ?? "")?.label;
  const when =
    start && end && `${format(start, "d MMM")} – ${format(end, "d MMM")}`;
  const who = guests > 0 && plural(guests, "guest");
  const summary = [where, when, who].filter(Boolean).join(" · ");

  return (
    <>
      <button
        type="button"
        onClick={onOpen}
        className="flex h-14 min-w-0 flex-1 items-center justify-center gap-2.5 rounded-full bg-white px-5 text-sm font-semibold shadow-pill md:hidden"
      >
        <FiSearch size={16} strokeWidth={3} className="shrink-0" aria-hidden />
        <span className="truncate">{summary || "Start your search"}</span>
      </button>
      <button
        type="button"
        onClick={onExpand}
        className="hidden h-12 items-center rounded-full bg-white pl-6 pr-2 text-sm font-semibold shadow-pill transition hover:shadow-float md:flex"
      >
        <span className="pr-4">{where || "Anywhere"}</span>
        <span className="border-x border-line px-4">{when || "Any time"}</span>
        <span className="px-4">{who || "Add guests"}</span>
        <span className="flex size-8 items-center justify-center rounded-full bg-brand-strong text-white">
          <FiSearch size={14} strokeWidth={3} aria-hidden />
        </span>
      </button>
    </>
  );
};

export default Search;
