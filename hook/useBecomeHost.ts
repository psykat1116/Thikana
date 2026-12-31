import { User } from "@/types/User";

import useRentModal from "@/hook/useRentModal";
import useLoginModal from "@/hook/useLoginModal";

// Opens the "create a listing" flow, or the login modal for signed-out visitors
const useBecomeHost = (currentUser?: User | null) => {
  const { onOpen: onRentOpen } = useRentModal();
  const { onOpen: onLoginOpen } = useLoginModal();
  return () => (currentUser ? onRentOpen() : onLoginOpen());
};

export default useBecomeHost;
