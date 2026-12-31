"use client";
import Image from "next/image";
import { format } from "date-fns";
import { useEffect, useRef, useState } from "react";
import { FiSearch } from "react-icons/fi";
import { useOnClickOutside } from "usehooks-ts";

import { plural } from "@/libs/format";
import useCountries from "@/hook/useCountries";
import Calendar from "@/components/inputs/Calendar";
import useSearchFilters from "@/hook/useSearchFilters";
import GuestFilters from "@/components/inputs/GuestFilters";

type Panel = "where" | "when" | "who";

interface SearchBarProps {
  initialPanel?: Panel;
  onDone: () => void;
}

// Where the white highlight sits inside the bar, and the panel below it. They
// are plain positions, so CSS can slide from one to the next.
const HIGHLIGHT: Record<Panel, string> = {
  where: "left-0 w-[37.5%]",
  when: "left-[37.5%] w-[31.25%]",
  who: "left-[68.75%] w-[31.25%]",
};
const PANEL: Record<Panel, string> = {
  where: "left-0 w-[420px]",
  when: "left-0 w-full",
  who: "left-[calc(100%-420px)] w-[420px]",
};

const SUGGESTED = ["IN", "TH", "ID", "AE", "FR", "IT", "JP", "US"];

const SearchBar: React.FC<SearchBarProps> = ({ initialPanel, onDone }) => {
  const filters = useSearchFilters();
  const { getAll, getByValue } = useCountries();
  const [isOpen, setIsOpen] = useState(!!initialPanel);
  // Remembered after closing, so the panel can fade out where it was
  const [current, setCurrent] = useState<Panel>(initialPanel ?? "where");
  const [wasOpened, setWasOpened] = useState(!!initialPanel);
  // Only slide from one open panel to another, not when opening the first one
  const [slides, setSlides] = useState(false);
  const panel = isOpen ? current : undefined;
  const [query, setQuery] = useState(
    getByValue(filters.locationValue)?.label ?? ""
  );
  const wrapper = useRef<HTMLFormElement>(null!);
  const box = useRef<HTMLDivElement>(null);

  const open = (name: Panel) => {
    if (name === panel) return;
    setSlides(isOpen);
    setCurrent(name);
    setIsOpen(true);
    setWasOpened(true);
  };
  const close = () => {
    setSlides(false);
    setIsOpen(false);
  };

  useOnClickOutside(wrapper, close);

  // The box is as tall as the panel in it, also while the list of countries
  // changes. CSS can't animate to "auto", so the height is measured.
  useEffect(() => {
    const content = box.current?.querySelector(`[data-panel="${current}"]`);
    if (!content) return;
    const observer = new ResizeObserver(() => {
      if (box.current) {
        box.current.style.height = `${(content as HTMLElement).offsetHeight}px`;
      }
    });
    observer.observe(content);
    return () => observer.disconnect();
  }, [current, wasOpened]);

  const selected = getByValue(filters.locationValue);
  const isTyping = query !== "" && query !== selected?.label;
  const countries = isTyping
    ? getAll()
        .filter((c) => c.label.toLowerCase().includes(query.toLowerCase()))
        .slice(0, 8)
    : SUGGESTED.map((code) => getByValue(code)!);

  const { startDate, endDate } = filters.range;
  const segment = (name: Panel) =>
    `relative h-full min-w-0 rounded-full px-8 text-left transition-colors ${
      panel === name ? "" : "hover:bg-black/5"
    }`;
  const layer = (name: Panel) => ({
    "data-panel": name,
    inert: panel !== name,
    className: `absolute top-0 transition-opacity duration-300 ${
      current === name ? "opacity-100 delay-75" : "opacity-0"
    }`,
  });

  const pickCountry = (value: string, label: string) => {
    filters.setLocationValue(value);
    setQuery(label);
    open("when");
  };

  return (
    <form
      ref={wrapper}
      role="search"
      className="@container relative mx-auto w-full max-w-[850px]"
      onKeyDown={(e) => e.key === "Escape" && close()}
      onSubmit={(e) => {
        e.preventDefault();
        // Enter in the country field picks the first match instead of being ignored
        if (panel === "where" && isTyping) {
          if (countries[0]) pickCountry(countries[0].value, countries[0].label);
          return;
        }
        close();
        filters.search();
        onDone();
      }}
    >
      <div
        className={`relative grid h-[66px] grid-cols-[1.2fr_1fr_1fr] items-center rounded-full text-sm shadow-pill transition-colors duration-300 ${
          panel ? "bg-neutral-200" : "bg-white"
        }`}
      >
        <span
          aria-hidden
          className={`absolute inset-y-0 rounded-full bg-white shadow-panel ease-glide ${
            HIGHLIGHT[current]
          } ${panel ? "" : "opacity-0"} ${
            slides
              ? "transition-[left,width,opacity] duration-450"
              : "transition-opacity duration-200"
          }`}
        />
        <label
          className={`${segment("where")} flex cursor-text flex-col justify-center`}
        >
          <span className="text-xs font-semibold">Where</span>
          <input
            value={query}
            autoComplete="off"
            placeholder="Search destinations"
            autoFocus={initialPanel === "where"}
            className="w-full bg-transparent outline-hidden placeholder:text-muted"
            onFocus={() => open("where")}
            // Also when it still has the focus from before
            onClick={() => open("where")}
            onChange={(e) => {
              setQuery(e.target.value);
              filters.setLocationValue("");
              open("where");
            }}
          />
        </label>
        <button
          type="button"
          aria-expanded={panel === "when"}
          className={segment("when")}
          onClick={() => open("when")}
        >
          <span className="block text-xs font-semibold">When</span>
          <span className={startDate ? "" : "text-muted"}>
            {startDate && endDate
              ? `${format(startDate, "d MMM")} – ${format(endDate, "d MMM")}`
              : "Add dates"}
          </span>
        </button>
        <div className={`${segment("who")} !p-0`}>
          <button
            type="button"
            aria-expanded={panel === "who"}
            className="h-full w-full rounded-full pl-8 pr-16 text-left"
            onClick={() => open("who")}
          >
            <span className="block text-xs font-semibold">Who</span>
            <span className={filters.guestCount ? "" : "text-muted"}>
              {filters.guestCount
                ? plural(filters.guestCount, "guest")
                : "Add guests"}
            </span>
          </button>
          <button
            type="submit"
            aria-label="Search"
            className={`absolute right-2 top-1/2 flex h-12 -translate-y-1/2 items-center overflow-hidden rounded-full bg-brand-strong pl-[15px] font-semibold text-white transition-[width,background-color] duration-450 ease-glide hover:bg-brand-dark ${
              panel ? "w-[106px]" : "w-12"
            }`}
          >
            <FiSearch size={18} strokeWidth={3} className="shrink-0" />
            <span
              aria-hidden
              className={`ml-2 transition-opacity duration-300 ${
                panel ? "" : "opacity-0"
              }`}
            >
              Search
            </span>
          </button>
        </div>
      </div>

      {wasOpened && (
        <div
          ref={box}
          className={`absolute top-[78px] origin-top overflow-hidden rounded-[32px] bg-white shadow-panel ease-glide starting:scale-95 starting:opacity-0 ${
            PANEL[current]
          } ${panel ? "" : "pointer-events-none scale-[0.97] opacity-0"} ${
            slides
              ? "transition-[left,width,height,opacity,scale] duration-450"
              : "transition-[opacity,scale] duration-250"
          }`}
        >
          {/* All three stay here and cross-fade. Each has its final width from
              the start, so nothing inside moves while the box changes shape. */}
          <div {...layer("where")}>
            <div className="max-h-[60vh] w-[420px] overflow-y-auto p-4">
              <p className="px-3 pb-2 text-xs font-medium text-muted">
                {isTyping ? "Matching destinations" : "Suggested destinations"}
              </p>
              {countries.length === 0 && (
                <p className="px-3 py-4 text-sm">No country matches “{query}”.</p>
              )}
              {countries.map((country) => (
                <button
                  key={country.value}
                  type="button"
                  className="flex w-full items-center gap-4 rounded-xl p-2 text-left transition hover:bg-surface"
                  onClick={() => pickCountry(country.value, country.label)}
                >
                  <span className="flex size-12 items-center justify-center rounded-xl bg-neutral-100">
                    <Image
                      src={`https://flagsapi.com/${country.value}/flat/32.png`}
                      alt=""
                      width={26}
                      height={26}
                    />
                  </span>
                  <span className="text-sm">
                    <span className="block font-medium">{country.label}</span>
                    <span className="text-muted">{country.region}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div {...layer("when")}>
            <div className="w-[100cqw] p-6">
              <Calendar
                months={2}
                value={filters.range}
                onChange={(value) => filters.setRange(value.selection)}
              />
            </div>
          </div>
          <div {...layer("who")}>
            <div className="w-[420px] p-8">
              <GuestFilters filters={filters} />
            </div>
          </div>
        </div>
      )}
    </form>
  );
};

export default SearchBar;
