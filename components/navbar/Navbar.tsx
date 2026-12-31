"use client";
import { User } from "@/types/User";
import { useEffect, useState } from "react";
import { FiHeart, FiHome, FiMap } from "react-icons/fi";
import { usePathname, useSearchParams } from "next/navigation";

import Logo from "@/components/navbar/Logo";
import Container from "@/components/Container";
import Search from "@/components/navbar/Search";
import NavLink from "@/components/navbar/NavLink";
import UserMenu from "@/components/navbar/UserMenu";
import SearchBar from "@/components/navbar/SearchBar";

interface NavbarProps {
  currentUser?: User | null;
}

const tabs = [
  { href: "/", label: "Homes", icon: FiHome },
  { href: "/favourites", label: "Wishlists", icon: FiHeart },
  { href: "/trips", label: "Trips", icon: FiMap },
];

const Navbar: React.FC<NavbarProps> = ({ currentUser }) => {
  const isHome = usePathname() === "/";
  const params = useSearchParams();
  const [scrolled, setScrolled] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 60);
      setExpanded(false);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const large = expanded || (isHome && !scrolled);

  return (
    <>
      {expanded && (
        <div
          aria-hidden
          className="fixed inset-0 z-30 hidden animate-fade bg-black/25 md:block"
          onClick={() => setExpanded(false)}
        />
      )}
      <header
        style={{ viewTransitionName: "site-header" }}
        className="fixed inset-x-0 top-0 z-40 print:hidden"
      >
        {/* The background is separate, so it can grow and shrink smoothly */}
        <div
          aria-hidden
          className={`absolute inset-x-0 top-0 -z-1 h-[81px] border-b border-neutral-200 bg-linear-to-b from-white to-neutral-50 transition-[height] duration-400 ease-smooth ${
            large ? "md:h-[183px]" : ""
          }`}
        />
        <Container>
          <div className="flex h-20 items-center gap-3 md:grid md:grid-cols-[1fr_auto_1fr]">
            <Logo />
            {large && (
              <nav aria-label="Main" className="hidden animate-rise justify-center gap-8 md:flex">
                {tabs.map((tab) => (
                  <NavLink
                    key={tab.href}
                    {...tab}
                    currentUser={currentUser}
                    className={(active) =>
                      `flex h-12 items-center gap-2.5 border-b-3 text-sm transition ${
                        active
                          ? "border-ink font-semibold"
                          : "border-transparent text-muted hover:text-ink"
                      }`
                    }
                  />
                ))}
              </nav>
            )}
            <div
              className={`flex min-w-0 flex-1 justify-center ${
                large ? "md:hidden" : "md:animate-shrink"
              }`}
            >
              <Search onExpand={() => setExpanded(true)} />
            </div>
            <div className="flex justify-end">
              <UserMenu currentUser={currentUser} />
            </div>
          </div>
          {large && (
            <div className="hidden animate-expand pb-8 pt-1 md:block">
              <SearchBar
                key={params?.toString()}
                initialPanel={expanded ? "where" : undefined}
                onDone={() => setExpanded(false)}
              />
            </div>
          )}
        </Container>
      </header>
      {/* Reserves the space the fixed header covers */}
      <div className={`print:hidden ${isHome ? "h-20 md:h-[183px]" : "h-20"}`} />
    </>
  );
};

export default Navbar;
