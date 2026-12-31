"use client";
import { useState } from "react";

import Button from "@/components/Button";
import { AmenityList } from "@/constant/amenities";

const FIRST = 10;

const ListingAmenities = ({ amenities }: { amenities: string[] }) => {
  const [showAll, setShowAll] = useState(false);
  const items = AmenityList.filter(({ label }) => amenities.includes(label));

  return (
    <section>
      <h2 className="mb-6 text-[22px] font-semibold tracking-tight">
        What this place offers
      </h2>
      <ul className="grid gap-4 sm:grid-cols-2">
        {(showAll ? items : items.slice(0, FIRST)).map(
          ({ label, icon: Icon }, index) => (
            <li
              key={label}
              className={`flex items-center gap-4 ${
                index >= FIRST ? "animate-rise" : ""
              }`}
            >
              <Icon size={24} className="shrink-0" aria-hidden />
              {label}
            </li>
          )
        )}
      </ul>
      {!showAll && items.length > FIRST && (
        <div className="mt-6 max-w-60">
          <Button
            outline
            label={`Show all ${items.length} amenities`}
            onClick={() => setShowAll(true)}
          />
        </div>
      )}
    </section>
  );
};

export default ListingAmenities;
