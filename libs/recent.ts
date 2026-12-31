export const RECENT_COOKIE = "recent";

const MAX_RECENT = 8;
const MONTH = 60 * 60 * 24 * 30; // Seconds

// People can edit their cookies, so only real ids are let through
export const parseRecent = (value = "") =>
  value
    .split(".")
    .filter((id) => /^[a-f\d]{24}$/i.test(id))
    .slice(0, MAX_RECENT);

// Kept in this browser only. A cookie, so the home page can show the places
// right away instead of adding them after it has loaded.
export const rememberVisit = (id: string) => {
  const current = document.cookie
    .split("; ")
    .find((cookie) => cookie.startsWith(`${RECENT_COOKIE}=`))
    ?.slice(RECENT_COOKIE.length + 1);
  const ids = [id, ...parseRecent(current).filter((item) => item !== id)];
  document.cookie = `${RECENT_COOKIE}=${ids
    .slice(0, MAX_RECENT)
    .join(".")}; path=/; max-age=${MONTH}; samesite=lax`;
};
