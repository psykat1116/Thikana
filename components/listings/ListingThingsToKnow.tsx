import { IconType } from "react-icons";
import { TbCalendarX, TbKey, TbShieldCheck } from "react-icons/tb";

import { Listing } from "@/types/Listing";
import { plural } from "@/libs/format";
import { REFUND_HOURS } from "@/libs/cancellation";
import { formatHour, RULES } from "@/constant/houseRules";
import { AmenityGroups, SAFETY } from "@/constant/amenities";

const safetyItems = AmenityGroups.find(({ title }) => title === SAFETY)!.items;

const ListingThingsToKnow = ({ listing }: { listing: Listing }) => {
  const { checkInTime, checkOutTime, guestCount, amenities } = listing;
  const safety = safetyItems
    .filter(({ label }) => amenities.includes(label))
    .map(({ label }) => label);

  const columns: [IconType, string, string[]][] = [
    [
      TbCalendarX,
      "Cancellation policy",
      [
        `Full refund if you cancel at least ${REFUND_HOURS} hours before check-in.`,
        "No refund if you cancel later than that.",
        "Full refund if the host cancels before your stay starts.",
      ],
    ],
    [
      TbKey,
      "House rules",
      [
        checkInTime ? `Check-in from ${formatHour(checkInTime)}` : "",
        checkOutTime ? `Checkout by ${formatHour(checkOutTime)}` : "",
        `${plural(guestCount, "guest")} maximum`,
        ...RULES.map(({ key, yes, no }) => {
          const allowed = listing[key];
          return allowed === null ? "" : allowed ? yes : no;
        }),
      ].filter(Boolean),
    ],
    [
      TbShieldCheck,
      "Safety",
      safety.length ? safety : ["The host hasn’t listed any safety equipment."],
    ],
  ];

  return (
    <section className="border-t border-line py-8">
      <h2 className="text-[22px] font-semibold tracking-tight">
        Things to know
      </h2>
      <div className="mt-6 grid gap-8 md:grid-cols-3 md:gap-12">
        {columns.map(([Icon, title, items]) => (
          <div key={title} className="flex gap-5 md:flex-col md:gap-4">
            <Icon size={32} strokeWidth={1.5} className="shrink-0" aria-hidden />
            <div>
              <h3 className="font-semibold">{title}</h3>
              <ul className="mt-2 flex flex-col gap-2 text-muted">
                {items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default ListingThingsToKnow;
