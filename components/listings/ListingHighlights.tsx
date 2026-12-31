import { IconType } from "react-icons";
import {
  TbCalendarCheck,
  TbDeviceLaptop,
  TbKey,
  TbMedal,
  TbParking,
  TbPaw,
  TbPool,
} from "react-icons/tb";

import { REFUND_HOURS } from "@/libs/cancellation";
import { RatedListing } from "@/types/Listing";

const MAX = 3;

// Every highlight comes from something we know about the place
const highlightsOf = ({ rating, amenities, petsAllowed }: RatedListing) => {
  const has = (label: string) => amenities.includes(label);
  const all: [boolean, IconType, string, string][] = [
    [
      !!rating && rating.count >= 3 && rating.average >= 4.8,
      TbMedal,
      "Guests love it here",
      `Rated ${rating?.average.toFixed(1)} out of 5 by past guests.`,
    ],
    [
      has("Self check-in"),
      TbKey,
      "Self check-in",
      "Let yourself in when you arrive.",
    ],
    [has("Pool"), TbPool, "Dive right in", "This place has a pool."],
    [
      has("Workspace") && has("Wifi"),
      TbDeviceLaptop,
      "Good for working",
      "There is wifi and a space to work.",
    ],
    [
      has("Free parking"),
      TbParking,
      "Park for free",
      "Free parking is available at the place.",
    ],
    [!!petsAllowed, TbPaw, "Bring your pet", "Pets are welcome here."],
  ];
  return [
    ...all.filter(([applies]) => applies).slice(0, MAX - 1),
    [
      true,
      TbCalendarCheck,
      `Free cancellation up to ${REFUND_HOURS} hours before check-in`,
      "Get a full refund if your plans change in time.",
    ] as const,
  ];
};

const ListingHighlights = ({ listing }: { listing: RatedListing }) => (
  <section>
    <h2 className="sr-only">Highlights</h2>
    <ul className="flex flex-col gap-6">
      {highlightsOf(listing).map(([, Icon, title, text]) => (
        <li key={title} className="flex items-start gap-5">
          <Icon size={28} className="shrink-0" aria-hidden />
          <div>
            <h3 className="font-semibold">{title}</h3>
            <p className="mt-0.5 text-sm text-muted">{text}</p>
          </div>
        </li>
      ))}
    </ul>
  </section>
);

export default ListingHighlights;
