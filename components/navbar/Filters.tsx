"use client";
import qs from "query-string";
import { useState } from "react";
import { FiSliders } from "react-icons/fi";
import { useRouter, useSearchParams } from "next/navigation";

import { SORTS } from "@/constant/sorts";
import Modal from "@/components/modals/Modal";

const PRICES = [
  ["minPrice", "Minimum"],
  ["maxPrice", "Maximum"],
] as const;

const FilterSheet = ({ onClose }: { onClose: () => void }) => {
  const router = useRouter();
  const params = useSearchParams();
  const [sort, setSort] = useState(params?.get("sort") ?? "");
  const [prices, setPrices] = useState({
    minPrice: params?.get("minPrice") ?? "",
    maxPrice: params?.get("maxPrice") ?? "",
  });

  const onSubmit = () => {
    let { minPrice, maxPrice } = prices;
    // Typed the wrong way round: the meaning is still clear
    if (minPrice && maxPrice && Number(minPrice) > Number(maxPrice)) {
      [minPrice, maxPrice] = [maxPrice, minPrice];
    }
    const url = qs.stringifyUrl({
      url: "/",
      query: {
        ...qs.parse(params?.toString() ?? ""),
        minPrice: minPrice || undefined,
        maxPrice: maxPrice || undefined,
        sort: sort || undefined,
      },
    });
    onClose();
    router.push(url);
  };

  return (
    <Modal
      isOpen
      title="Filters"
      actionLabel="Show places"
      secondaryLabel="Clear all"
      secondaryAction={() => {
        setSort("");
        setPrices({ minPrice: "", maxPrice: "" });
      }}
      onClose={onClose}
      onSubmit={onSubmit}
      body={
        <div className="flex flex-col gap-8">
          <fieldset>
            <legend className="text-xl font-semibold">Price per night</legend>
            <div className="mt-4 grid grid-cols-2 gap-4">
              {PRICES.map(([key, label]) => (
                <label key={key} className="text-sm text-muted">
                  {label}
                  <span className="relative mt-1 block text-base text-ink">
                    <span aria-hidden className="absolute left-4 top-3">
                      ₹
                    </span>
                    <input
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={7}
                      placeholder="Any"
                      value={prices[key]}
                      onChange={(e) =>
                        setPrices({
                          ...prices,
                          [key]: e.target.value.replace(/\D/g, ""),
                        })
                      }
                      className="h-12 w-full rounded-xl border border-neutral-400 pl-8 pr-4 outline-hidden transition focus:border-ink focus:ring-1 focus:ring-ink"
                    />
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-xl font-semibold">Sort by</legend>
            {SORTS.map(({ value, label }) => (
              <label
                key={label}
                className="flex min-h-11 cursor-pointer items-center justify-between"
              >
                {label}
                <input
                  type="radio"
                  name="sort"
                  value={value}
                  checked={sort === value}
                  onChange={() => setSort(value)}
                  className="size-5 accent-ink"
                />
              </label>
            ))}
          </fieldset>
        </div>
      }
    />
  );
};

const Filters = () => {
  const params = useSearchParams();
  const [isOpen, setIsOpen] = useState(false);
  const active = [
    params?.get("minPrice") || params?.get("maxPrice"),
    params?.get("sort"),
  ].filter(Boolean).length;

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={active ? `Filters, ${active} active` : "Filters"}
        className={`relative flex h-12 shrink-0 items-center gap-2 rounded-xl border px-4 text-sm font-medium transition hover:border-ink ${
          active ? "border-ink bg-surface" : "border-line"
        }`}
      >
        <FiSliders size={16} aria-hidden />
        <span className="hidden md:inline">Filters</span>
        {active > 0 && (
          <span
            aria-hidden
            className="absolute -right-2 -top-2 flex size-5 items-center justify-center rounded-full bg-ink text-xs text-white"
          >
            {active}
          </span>
        )}
      </button>
      {/* Mounted only while open, so it starts from the current URL */}
      {isOpen && <FilterSheet onClose={() => setIsOpen(false)} />}
    </>
  );
};

export default Filters;
