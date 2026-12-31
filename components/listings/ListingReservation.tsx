"use client";
import { format } from "date-fns";
import { Range } from "react-date-range";

import { isRefundable, REFUND_HOURS } from "@/libs/cancellation";
import { priceStay, Rates } from "@/libs/pricing";
import Rating from "@/components/Rating";
import { RatingSummary } from "@/types/Listing";
import Button from "@/components/Button";
import PriceLines from "@/components/PriceLines";
import { formatPrice, plural } from "@/libs/format";
import Calendar from "@/components/inputs/Calendar";

interface ListingReservationProps {
  rates: Rates;
  rating?: RatingSummary;
  quote?: ReturnType<typeof priceStay>; // Once dates are chosen
  isCalendarOpen: boolean;
  onToggleCalendar: () => void;
  onChangeDate: (value: Range) => void;
  onSubmit: () => void;
  disabled?: boolean;
  disabledDates: Date[];
  lastCheckout?: Date;
  dateRange: Range;
}

const ListingReservation: React.FC<ListingReservationProps> = ({
  rates,
  rating,
  quote,
  isCalendarOpen,
  onToggleCalendar,
  dateRange,
  onChangeDate,
  onSubmit,
  disabled,
  disabledDates,
  lastCheckout,
}) => {
  const nights = quote?.nights ?? 0;
  const dates = [
    ["Check-in", dateRange.startDate],
    ["Checkout", nights > 0 ? dateRange.endDate : undefined],
  ] as const;

  return (
    <div className="rounded-card border border-line bg-white p-6 shadow-float">
      <div className="flex items-baseline justify-between gap-3">
        <p>
          <span className="text-[22px] font-semibold">
            {formatPrice(quote ? quote.total : rates.price)}
          </span>{" "}
          {nights ? `for ${plural(nights, "night")}` : "per night"}
        </p>
        <span className="text-sm font-medium">
          <Rating rating={rating} />
        </span>
      </div>
      {!quote && !!rates.weekendPrice && (
        <p className="mt-1 text-sm text-muted">
          {formatPrice(rates.weekendPrice)} on Friday and Saturday nights
        </p>
      )}
      {!quote && rates.discounts.length > 0 && (
        <p className="mt-1 text-sm text-green-700">
          {rates.discounts
            .map(({ nights, percent }) => `${percent}% off from ${nights} nights`)
            .join(", ")}
        </p>
      )}
      <button
        type="button"
        aria-expanded={isCalendarOpen}
        onClick={onToggleCalendar}
        className="mt-5 grid w-full grid-cols-2 divide-x divide-neutral-400 rounded-xl border border-neutral-400 text-left text-sm transition hover:border-ink"
      >
        {dates.map(([label, date]) => (
          <span key={label} className="px-3 py-2.5">
            <span className="block text-xs font-semibold">{label}</span>
            <span className={date ? "" : "text-muted"}>
              {date ? format(date, "d MMM yyyy") : "Add date"}
            </span>
          </span>
        ))}
      </button>
      {isCalendarOpen && (
        <div className="-mx-3 mt-2 origin-top animate-pop">
          <Calendar
            value={dateRange}
            disabledDates={disabledDates}
            maxDate={lastCheckout}
            onChange={(value) => onChangeDate(value.selection)}
          />
        </div>
      )}
      <div className="mt-4">
        <Button
          disabled={disabled}
          label={nights ? "Reserve" : "Check availability"}
          onClick={onSubmit}
        />
      </div>
      {quote && (
        <>
          <p className="mt-3 text-center text-sm text-muted">
            You’ll pay with Razorpay in the next step.{" "}
            {isRefundable(dateRange.startDate!)
              ? `Full refund if you cancel at least ${REFUND_HOURS} hours before check-in.`
              : `No refund if you cancel: check-in is less than ${REFUND_HOURS} hours away.`}
          </p>
          <div className="mt-5">
            <PriceLines lines={quote.lines} total={quote.total} />
          </div>
        </>
      )}
    </div>
  );
};

export default ListingReservation;
