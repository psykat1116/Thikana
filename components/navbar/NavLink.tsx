"use client";
import Link from "next/link";
import { User } from "@/types/User";
import { IconType } from "react-icons";
import { usePathname } from "next/navigation";

import useLoginModal from "@/hook/useLoginModal";

interface NavLinkProps {
  href: string;
  label: string;
  icon: IconType;
  currentUser?: User | null;
  className: (active: boolean) => string;
}

const NavLink: React.FC<NavLinkProps> = ({
  href,
  label,
  icon: Icon,
  currentUser,
  className,
}) => {
  const active = usePathname() === href;
  const { onOpen } = useLoginModal();
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={className(active)}
      onClick={(e) => {
        // Everything except the home page needs an account
        if (href !== "/" && !currentUser) {
          e.preventDefault();
          onOpen();
        }
      }}
    >
      <Icon size={24} aria-hidden />
      {label}
    </Link>
  );
};

export default NavLink;
