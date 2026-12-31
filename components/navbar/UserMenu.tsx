"use client";
import { User } from "@/types/User";
import { signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useOnClickOutside } from "usehooks-ts";
import { useState, useRef } from "react";
import {
  FiBarChart2,
  FiCalendar,
  FiHeart,
  FiHome,
  FiKey,
  FiLogIn,
  FiLogOut,
  FiMap,
  FiMenu,
  FiPlusCircle,
  FiUser,
  FiUserPlus,
} from "react-icons/fi";

import Avatar from "@/components/Avatar";
import useBecomeHost from "@/hook/useBecomeHost";
import useLoginModal from "@/hook/useLoginModal";
import MenuItem from "@/components/navbar/MenuItem";
import useRegisterModal from "@/hook/useRegisterModal";

interface UserMenuProps {
  currentUser?: User | null;
}

const circle =
  "flex size-11 shrink-0 items-center justify-center rounded-full bg-neutral-100 transition hover:bg-neutral-200";

const UserMenu: React.FC<UserMenuProps> = ({ currentUser }) => {
  const router = useRouter();
  const { onOpen: onRegisterOpen } = useRegisterModal();
  const { onOpen: onLoginOpen } = useLoginModal();
  const becomeHost = useBecomeHost(currentUser);
  const [isOpen, setIsOpen] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null!);

  useOnClickOutside(wrapper, () => setIsOpen(false));

  // Runs a menu action and closes the menu
  const pick = (action: () => void) => () => {
    setIsOpen(false);
    action();
  };
  const go = (path: string) => pick(() => router.push(path));

  return (
    <div
      ref={wrapper}
      className="relative flex shrink-0 items-center gap-3"
      onKeyDown={(e) => e.key === "Escape" && setIsOpen(false)}
    >
      <button
        type="button"
        onClick={becomeHost}
        className="hidden min-h-11 rounded-full px-3 text-sm font-semibold transition hover:bg-neutral-100 lg:block"
      >
        Become a host
      </button>
      <button
        type="button"
        className={`${circle} hidden md:flex`}
        aria-label={currentUser ? "Your trips" : "Log in"}
        onClick={currentUser ? go("/trips") : pick(onLoginOpen)}
      >
        {currentUser ? (
          <Avatar src={currentUser.image} name={currentUser.name} size={44} />
        ) : (
          <FiUser size={20} />
        )}
      </button>
      <button
        type="button"
        className={circle}
        aria-label="Menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
      >
        <FiMenu size={18} />
      </button>
      {isOpen && (
        <div className="absolute right-0 top-14 z-10 w-64 origin-top-right animate-pop overflow-hidden rounded-2xl bg-white py-2 text-sm shadow-panel">
          {currentUser ? (
            <>
              <MenuItem label="Wishlists" icon={FiHeart} onClick={go("/favourites")} />
              <MenuItem label="Trips" icon={FiMap} onClick={go("/trips")} />
              <hr className="my-2" />
              <MenuItem label="Dashboard" icon={FiBarChart2} onClick={go("/dashboard")} />
              <MenuItem label="Reservations" icon={FiCalendar} onClick={go("/reservation")} />
              <MenuItem label="Your listings" icon={FiHome} onClick={go("/properties")} />
              <MenuItem label="Create a listing" icon={FiPlusCircle} onClick={pick(becomeHost)} />
              <hr className="my-2" />
              <MenuItem label="Profile" icon={FiUser} onClick={go("/profile")} />
              <MenuItem label="Login methods" icon={FiKey} onClick={go("/account")} />
              <MenuItem label="Log out" icon={FiLogOut} onClick={pick(() => signOut())} />
            </>
          ) : (
            <>
              <MenuItem label="Log in" icon={FiLogIn} onClick={pick(onLoginOpen)} />
              <MenuItem label="Sign up" icon={FiUserPlus} onClick={pick(onRegisterOpen)} />
              <hr className="my-2" />
              <MenuItem label="Become a host" icon={FiHome} onClick={pick(becomeHost)} />
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default UserMenu;
