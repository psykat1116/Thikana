"use client";
import Link from "next/link";
import { User } from "@/types/User";
import { usePathname } from "next/navigation";

import { site } from "@/constant/site";
import Wordmark from "@/components/Wordmark";
import Container from "@/components/Container";
import useLoginModal from "@/hook/useLoginModal";
import useBecomeHost from "@/hook/useBecomeHost";

const link =
  "inline-flex min-h-11 items-center text-left text-muted transition-colors duration-200 hover:text-ink md:min-h-9";

const explore = ["Beach", "Countryside", "Islands", "Castles"];

const Column = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <div>
    <h2 className="mb-2 text-sm font-semibold">{title}</h2>
    <ul className="text-[15px]">{children}</ul>
  </div>
);

const Footer = ({ currentUser }: { currentUser?: User | null }) => {
  const pathname = usePathname();
  const becomeHost = useBecomeHost(currentUser);
  const { onOpen } = useLoginModal();

  const account = (href: string, label: string) => (
    <li>
      {currentUser ? (
        <Link href={href} className={link}>
          {label}
        </Link>
      ) : (
        <button type="button" className={link} onClick={onOpen}>
          {label}
        </button>
      )}
    </li>
  );

  return (
    <footer
      className={`overflow-hidden border-t print:hidden border-line bg-white ${
        // Leaves room for the booking bar on phones
        pathname?.startsWith("/listing/") ? "pb-20 md:pb-0" : ""
      }`}
    >
      <Container>
        <div className="flex flex-col gap-12 pb-14 pt-16 lg:flex-row lg:justify-between lg:pt-20">
          <div className="max-w-md">
            <p className="text-3xl font-semibold leading-tight tracking-tight text-balance md:text-[40px]">
              Find a place that feels like yours.
            </p>
            <p className="mt-4 text-muted">
              Thikana is Hindi for an address, a place to stay.
            </p>
          </div>
          <nav
            aria-label="Footer"
            className="grid grid-cols-2 gap-x-8 gap-y-8 sm:grid-cols-3 lg:gap-x-20"
          >
            <Column title="Explore">
              {explore.map((category) => (
                <li key={category}>
                  <Link href={`/?category=${category}`} className={link}>
                    {category}
                  </Link>
                </li>
              ))}
            </Column>
            <Column title="Account">
              {account("/trips", "Trips")}
              {account("/favourites", "Wishlists")}
              {account("/profile", "Profile")}
              {account("/account", "Login methods")}
            </Column>
            <Column title="Hosting">
              <li>
                <button type="button" className={link} onClick={becomeHost}>
                  Become a host
                </button>
              </li>
              {account("/dashboard", "Dashboard")}
              {account("/properties", "Your listings")}
              {account("/reservation", "Reservations")}
            </Column>
          </nav>
        </div>
        <div className="flex flex-col gap-1 border-t border-line py-6 text-sm text-muted sm:flex-row sm:justify-between">
          <p suppressHydrationWarning>
            © {new Date().getFullYear()} {site.name}
          </p>
          <p>A demo project, not a real booking service.</p>
        </div>
        {/* The logo across the full width, cut off by the bottom of the page */}
        <div
          aria-hidden
          className="pointer-events-none flex h-[17vw] justify-center text-[27vw] text-neutral-100"
        >
          <Wordmark />
        </div>
      </Container>
    </footer>
  );
};

export default Footer;
