"use client";
import { User } from "@/types/User";
import { GiCastle, GiWindmill } from "react-icons/gi";
import { MdOutlineVilla } from "react-icons/md";
import { TbBeach } from "react-icons/tb";

import useBecomeHost from "@/hook/useBecomeHost";

const tiles = [
  { icon: MdOutlineVilla, className: "bg-white text-brand-strong" },
  { icon: TbBeach, className: "translate-y-6 bg-brand text-white" },
  { icon: GiWindmill, className: "bg-ink text-white" },
  { icon: GiCastle, className: "translate-y-6 bg-white text-ink" },
];

const HostBanner = ({ currentUser }: { currentUser?: User | null }) => {
  const becomeHost = useBecomeHost(currentUser);
  return (
    <section className="flex items-center justify-between gap-10 overflow-hidden rounded-[32px] bg-linear-to-br from-rose-50 via-rose-100 to-orange-100 px-8 py-12 md:px-16 md:py-16">
      <div className="max-w-xl">
        <h2 className="text-3xl font-semibold tracking-tight text-balance md:text-[44px] md:leading-[1.1]">
          Your place could be someone’s favourite stay
        </h2>
        <p className="mt-4 text-neutral-700 md:text-lg">
          Add your photos, set a price per night and start hosting in a few minutes.
        </p>
        <button
          type="button"
          onClick={becomeHost}
          className="mt-8 min-h-12 rounded-full bg-ink px-7 font-semibold text-white transition hover:bg-black active:scale-[0.98]"
        >
          Become a host
        </button>
      </div>
      <div aria-hidden className="hidden shrink-0 grid-cols-4 gap-4 pb-6 lg:grid">
        {tiles.map(({ icon: Icon, className }, i) => (
          <div
            key={i}
            className={`flex size-24 items-center justify-center rounded-3xl shadow-float xl:size-32 ${className}`}
          >
            <Icon className="size-1/2" />
          </div>
        ))}
      </div>
    </section>
  );
};

export default HostBanner;
