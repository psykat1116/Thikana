import Link from "next/link";

import { site } from "@/constant/site";
import Wordmark from "@/components/Wordmark";

const Logo = () => {
  return (
    <Link
      href="/"
      aria-label={`${site.name} home`}
      className="hidden min-h-11 shrink-0 items-center justify-self-start rounded-lg text-[30px] md:flex"
    >
      <Wordmark />
    </Link>
  );
};

export default Logo;
