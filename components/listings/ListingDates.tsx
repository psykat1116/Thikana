"use client";
import { format } from "date-fns";
import { Range } from "react-date-range";
import { useMediaQuery } from "usehooks-ts";

import { plural } from "@/libs/format";
import Calendar from "@/components/inputs/Calendar";

interface ListingDatesProps {
  nights: number;
  dateRange: Range;
  disabledDates: Date[];
  lastCheckout?: Date;
  onChangeDate: (value: Range) => void;
  onClear: () => void;
}

const ListingDates: React.FC<ListingDatesProps> = ({
  nights,
  dateRange,
  disabledDates,
  lastCheckout,
  onChangeDate,
  onClear,
}) => {
  const isWide = useMediaQuery("(min-width: 1024px)", {
    initializeWithValue: false,
  });
  const { startDate, endDate } = dateRange;
  const day = (date: Date) => format(date, "d MMM yyyy");

  let subtitle = "Crossed-out days are not available.";
  if (startDate) subtitle = "Now choose your checkout day.";
  if (nights) subtitle = `${day(startDate!)} – ${day(endDate!)}`;

  return (
    <section>
      <h2 className="text-[22px] font-semibold tracking-tight">
        {nights ? plural(nights, "night") : "Select your dates"}
      </h2>
      <p className="mt-1 text-sm text-muted" aria-live="polite">
        {subtitle}
      </p>
      <div className="-mx-3 mt-3">
        <Calendar
          months={isWide ? 2 : 1}
          value={dateRange}
          maxDate={lastCheckout}
          disabledDates={disabledDates}
          onChange={(value) => onChangeDate(value.selection)}
        />
      </div>
      {startDate && (
        <button
          type="button"
          onClick={onClear}
          className="mt-1 min-h-11 text-sm font-semibold underline"
        >
          Clear dates
        </button>
      )}
    </section>
  );
};

export default ListingDates;
