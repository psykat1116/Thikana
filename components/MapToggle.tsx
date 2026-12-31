"use client";
import qs from "query-string";
import Link from "next/link";
import { FiList, FiMap } from "react-icons/fi";
import { useSearchParams } from "next/navigation";

// The map is part of the address, so it survives new filters and can be shared
const MapToggle = ({ isMap }: { isMap: boolean }) => {
  const params = useSearchParams();
  const Icon = isMap ? FiList : FiMap;
  return (
    <Link
      scroll={false}
      href={qs.stringifyUrl({
        url: "/",
        query: {
          ...qs.parse(params?.toString() ?? ""),
          view: isMap ? undefined : "map",
        },
      })}
      className="fixed bottom-20 left-1/2 z-20 flex h-12 -translate-x-1/2 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white shadow-panel transition hover:scale-105 active:scale-95 md:bottom-8"
    >
      {isMap ? "Show list" : "Show map"}
      <Icon size={16} aria-hidden />
    </Link>
  );
};

export default MapToggle;
