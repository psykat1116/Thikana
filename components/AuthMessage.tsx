"use client";
import { useEffect } from "react";
import toast from "react-hot-toast";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import useLoginModal from "@/hook/useLoginModal";

// next-auth sends failed logins back here with ?error=...; explain what happened
const AuthMessage = ({ isLoggedIn }: { isLoggedIn: boolean }) => {
  const router = useRouter();
  const pathname = usePathname();
  const error = useSearchParams()?.get("error");
  const { onOpen } = useLoginModal();

  useEffect(() => {
    if (!error || pathname !== "/") return;

    let message = "We couldn't log you in. Please try again.";
    if (isLoggedIn) {
      // Only connecting another login method can fail while logged in
      message =
        error === "OAuthAccountNotLinked"
          ? "That login is already used by another account here."
          : "We couldn't connect that login. Please try again.";
    } else if (error === "OAuthAccountNotLinked") {
      message =
        "This email already has an account. Log in the way you first signed up, then connect other logins under Login methods.";
    }
    toast.error(message, { id: "auth-error", duration: 10000 });

    if (!isLoggedIn) onOpen();
    router.replace(isLoggedIn ? "/account" : "/");
  }, [error, isLoggedIn, onOpen, pathname, router]);

  return null;
};

export default AuthMessage;
