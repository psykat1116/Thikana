"use client";
import useCountries from "@/hook/useCountries";
import Modal from "@/components/modals/Modal";
import useSearchModal from "@/hook/useSearchModal";
import Calendar from "@/components/inputs/Calendar";
import useSearchFilters from "@/hook/useSearchFilters";
import GuestFilters from "@/components/inputs/GuestFilters";
import CountrySelect from "@/components/inputs/CountrySelect";

const SearchSheet = () => {
  const { onClose } = useSearchModal();
  const { getByValue } = useCountries();
  const filters = useSearchFilters();

  return (
    <Modal
      isOpen
      title="Search"
      actionLabel="Search"
      secondaryLabel="Clear all"
      secondaryAction={filters.clear}
      onClose={onClose}
      onSubmit={() => {
        onClose();
        filters.search();
      }}
      body={
        <div className="flex flex-col gap-8">
          <section>
            <h3 className="mb-3 text-xl font-semibold">Where to?</h3>
            <CountrySelect
              placeholder="Anywhere"
              value={getByValue(filters.locationValue)}
              onChange={(value) => filters.setLocationValue(value?.value ?? "")}
            />
          </section>
          <section>
            <h3 className="mb-1 text-xl font-semibold">When’s your trip?</h3>
            <Calendar
              value={filters.range}
              onChange={(value) => filters.setRange(value.selection)}
            />
          </section>
          <section>
            <h3 className="mb-4 text-xl font-semibold">Who’s coming?</h3>
            <GuestFilters filters={filters} />
          </section>
        </div>
      }
    />
  );
};

// Mounted only while open, so it always starts from the current URL filters
const SearchModal = () => {
  const { isOpen } = useSearchModal();
  return isOpen ? <SearchSheet /> : null;
};

export default SearchModal;
