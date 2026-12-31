"use client";
import { User } from "@/types/User";
import { usePathname } from "next/navigation";
import { FiHeart, FiHome, FiMap, FiSearch } from "react-icons/fi";

import NavLink from "@/components/navbar/NavLink";

const items = [
  { href: "/", label: "Explore", icon: FiSearch },
  { href: "/favourites", label: "Wishlists", icon: FiHeart },
  { href: "/trips", label: "Trips", icon: FiMap },
  { href: "/properties", label: "Hosting", icon: FiHome },
];

const MobileNav = ({ currentUser }: { currentUser?: User | null }) => {
  // Listing pages show their own booking bar in this spot
  if (usePathname()?.startsWith("/listing/")) return null;
  return (
    <nav
      aria-label="Main"
      className="print:hidden sticky bottom-0 z-30 flex justify-around border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {items.map((item) => (
        <NavLink
          key={item.href}
          {...item}
          currentUser={currentUser}
          className={(active) =>
            `flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium ${
              active ? "text-brand-strong" : "text-muted"
            }`
          }
        />
      ))}
    </nav>
  );
};

export default MobileNav;
