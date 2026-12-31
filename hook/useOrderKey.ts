import { useRef } from "react";

// Not randomUUID: browsers only offer that on https and localhost
const newKey = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");

// One key per stay the guest tries to book. Trying again sends the same key, so
// the server returns the same order and the guest can't pay twice.
const useOrderKey = () => {
  const attempt = useRef({ stay: "", key: "" });

  const keyFor = (stay: string) => {
    if (attempt.current.stay !== stay) attempt.current = { stay, key: newKey() };
    return attempt.current.key;
  };

  const forget = () => {
    attempt.current = { stay: "", key: "" };
  };

  // Without a clear answer the order may exist or even be paid, so keep its key
  const onError = (error: any) => {
    if (error.response?.status < 500) forget();
  };

  return { keyFor, forget, onError };
};

export default useOrderKey;
