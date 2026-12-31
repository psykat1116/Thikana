"use client";
import { RangeKeyDict, Range, DateRange } from "react-date-range";

import "react-date-range/dist/styles.css";
import "react-date-range/dist/theme/default.css";

interface CalendarProps {
  value: Range;
  disabledDates?: Date[];
  maxDate?: Date;
  months?: number;
  onChange: (value: RangeKeyDict) => void;
}

const Calendar: React.FC<CalendarProps> = ({
  value,
  disabledDates,
  maxDate,
  months = 1,
  onChange,
}) => {
  // Without an (invalid) end date the picker highlights every day when nothing is selected
  const range = value.startDate
    ? value
    : { ...value, startDate: undefined, endDate: new Date("") };
  return (
    <DateRange
      rangeColors={["#222222"]}
      ranges={[range]}
      months={months}
      direction={months > 1 ? "horizontal" : "vertical"}
      showDateDisplay={false}
      showMonthAndYearPickers={false}
      minDate={new Date()}
      maxDate={maxDate}
      disabledDates={disabledDates}
      onChange={onChange}
      moveRangeOnFirstSelection={false}
      // Keeps both months in place when a day in the second one is chosen
      preventSnapRefocus
    />
  );
};

export default Calendar;
