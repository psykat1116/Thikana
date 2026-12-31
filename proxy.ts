import { withAuth } from "next-auth/middleware";
export default withAuth;

export const config = {
  matcher: [
    "/trips/:path*",
    "/reservation",
    "/properties/:path*",
    "/favourites/:path*",
    "/dashboard",
    "/account",
    "/profile",
  ],
};
