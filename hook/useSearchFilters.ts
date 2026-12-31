"use client";
import qs from "query-string";
import { useState } from "react";
import { formatISO } from "date-fns";
import { Range } from "react-date-range";
import { useRouter, useSearchParams } from "next/navigation";

import { parseDay } from "@/libs/format";

const emptyRange: Range = { key: "selection" };

const useSearchFilters = () => {
  const router = useRouter();
  const params = useSearchParams();
  const count = (key: string) => Number(params?.get(key)) || 0;

  const [locationValue, setLocationValue] = useState(
    params?.get("locationValue") || ""
  );
  const [range, setRange] = useState<Range>({
    startDate: parseDay(params?.get("startDate")),
    endDate: parseDay(params?.get("endDate")),
    key: "selection",
  });
  const [guestCount, setGuestCount] = useState(count("guestCount"));
  const [roomCount, setRoomCount] = useState(count("roomCount"));
  const [bathroomCount, setBathroomCount] = useState(count("bathroomCount"));

  const clear = () => {
    setLocationValue("");
    setRange(emptyRange);
    setGuestCount(0);
    setRoomCount(0);
    setBathroomCount(0);
  };

  const search = () => {
    const hasDates = range.startDate && range.endDate;
    const url = qs.stringifyUrl({
      url: "/",
      query: {
        category: params?.get("category") || undefined,
        minPrice: params?.get("minPrice") || undefined,
        maxPrice: params?.get("maxPrice") || undefined,
        sort: params?.get("sort") || undefined,
        view: params?.get("view") || undefined,
        locationValue: locationValue || undefined,
        startDate: hasDates ? formatISO(range.startDate!) : undefined,
        endDate: hasDates ? formatISO(range.endDate!) : undefined,
        guestCount: guestCount || undefined,
        roomCount: roomCount || undefined,
        bathroomCount: bathroomCount || undefined,
      },
    });
    router.push(url);
  };

  return {
    locationValue,
    setLocationValue,
    range,
    setRange,
    guestCount,
    setGuestCount,
    roomCount,
    setRoomCount,
    bathroomCount,
    setBathroomCount,
    clear,
    search,
  };
};

export default useSearchFilters;
