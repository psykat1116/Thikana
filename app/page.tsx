import { cookies } from "next/headers";
import { ViewTransition } from "react";

import Empty from "@/components/Empty";
import Container from "@/components/Container";
import getListingsByIds from "@/actions/getListingsByIds";
import { parseRecent, RECENT_COOKIE } from "@/libs/recent";
import getListings from "@/actions/getListings";
import getCurrentUser from "@/actions/getCurrentUser";
import { getRoughPins } from "@/actions/getPin";
import MapToggle from "@/components/MapToggle";
import HomeClient from "@/components/HomeClient";
import Categories from "@/components/navbar/Categories";

export const dynamic = "force-dynamic";

interface HomeProps {
  searchParams: Promise<{
    userId?: string;
    guestCount?: number;
    roomCount?: number;
    bathroomCount?: number;
    startDate?: string;
    endDate?: string;
    locationValue?: string;
    category?: string;
    minPrice?: string;
    maxPrice?: string;
    sort?: string;
    view?: string;
  }>;
}

const Home = async ({ searchParams }: HomeProps) => {
  const filters = await searchParams;
  const [listings, currentUser] = await Promise.all([
    getListings(filters),
    getCurrentUser(),
  ]);
  const isMap = filters.view === "map";
  const pins = isMap
    ? await getRoughPins(listings.map(({ id }) => id))
    : undefined;
  const { userId, guestCount, roomCount, bathroomCount } = filters;
  const { startDate, endDate, locationValue, category } = filters;
  const { minPrice, maxPrice, sort } = filters;
  const isFiltered = [
    userId,
    guestCount,
    roomCount,
    bathroomCount,
    startDate,
    endDate,
    locationValue,
    category,
    minPrice,
    maxPrice,
    sort,
  ].some(Boolean);
  const recent =
    isFiltered || isMap
      ? []
      : await getListingsByIds(
          parseRecent((await cookies()).get(RECENT_COOKIE)?.value)
        );

  return (
    <Container>
      <Categories />
      {/* New filters give a new key, so the old results fade into the new ones */}
      <ViewTransition
        key={JSON.stringify(filters)}
        enter="page"
        exit="page"
        default="none"
      >
        <div>
          {listings.length === 0 ? (
            <Empty
              action={isFiltered ? "reset" : undefined}
              title={isFiltered ? undefined : "No places yet"}
              subtitle={
                isFiltered
                  ? undefined
                  : "Be the first to host: choose “Become a host”."
              }
            />
          ) : (
            <HomeClient
              listings={listings}
              currentUser={currentUser}
              isFiltered={isFiltered}
              pins={pins}
              recent={recent}
            />
          )}
        </div>
      </ViewTransition>
      {listings.length > 0 && <MapToggle isMap={isMap} />}
    </Container>
  );
};

export default Home;
