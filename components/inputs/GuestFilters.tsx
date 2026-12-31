import Counter from "@/components/inputs/Counter";
import useSearchFilters from "@/hook/useSearchFilters";

const GuestFilters = ({
  filters,
}: {
  filters: ReturnType<typeof useSearchFilters>;
}) => (
  <div className="flex flex-col divide-y divide-neutral-200 *:py-4 *:first:pt-0 *:last:pb-0">
    <Counter
      title="Guests"
      subtitle="How many are coming?"
      min={0}
      value={filters.guestCount}
      onChange={filters.setGuestCount}
    />
    <Counter
      title="Rooms"
      subtitle="Minimum rooms you need"
      min={0}
      value={filters.roomCount}
      onChange={filters.setRoomCount}
    />
    <Counter
      title="Bathrooms"
      subtitle="Minimum bathrooms you need"
      min={0}
      value={filters.bathroomCount}
      onChange={filters.setBathroomCount}
    />
  </div>
);

export default GuestFilters;
