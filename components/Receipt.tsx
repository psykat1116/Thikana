"use client";
import Link from "next/link";
import { format } from "date-fns";

import { site } from "@/constant/site";
import type { Trip } from "@/actions/getTrip";
import Button from "@/components/Button";
import { plural } from "@/libs/format";
import { placeName } from "@/libs/places";
import { paidLines } from "@/libs/pricing";
import Wordmark from "@/components/Wordmark";
import useCountries from "@/hook/useCountries";
import { localDay, nightsBetween } from "@/libs/dates";
import PriceLines from "@/components/PriceLines";

const Receipt = ({ trip, guest }: { trip: Trip; guest: string }) => {
  const { listing, payment, startDate, endDate } = trip;
  const { getByValue } = useCountries();
  const day = (date: Date) => format(localDay(date), "d MMMM yyyy");

  const rows: [string, string][] = [
    ["Guest", guest],
    ["Place", listing.title],
    [
      "Location",
      placeName(listing.city, getByValue(listing.locationValue)?.label),
    ],
    ["Host", listing.user.name ?? "Host"],
    ["Check-in", day(startDate)],
    ["Checkout", day(endDate)],
    ["Length", plural(nightsBetween(startDate, endDate), "night")],
    ["Booked on", day(trip.createdAt)],
    ["Booking number", trip.id],
    ...(payment
      ? ([["Payment ID", payment.paymentId]] as [string, string][])
      : []),
  ];

  return (
    <div className="mx-auto max-w-[640px] px-6 pt-10 print:pt-0">
      <div className="mb-6 flex items-center justify-between gap-4 print:hidden">
        <Link
          href={`/trips/${trip.id}`}
          className="inline-flex min-h-11 items-center text-sm font-semibold underline"
        >
          Back to your trip
        </Link>
        <div className="w-40">
          <Button small label="Print or save" onClick={() => window.print()} />
        </div>
      </div>
      <div className="rounded-card border border-line p-8 print:border-0 print:p-0">
        <div className="flex items-end justify-between gap-4 border-b border-line pb-6">
          <h1 className="text-2xl font-semibold tracking-tight">Receipt</h1>
          <span className="text-2xl">
            <Wordmark />
          </span>
        </div>
        <dl className="py-6">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-6 py-1.5">
              <dt className="text-muted">{label}</dt>
              <dd
                className="min-w-0 break-words text-right"
                suppressHydrationWarning
              >
                {value}
              </dd>
            </div>
          ))}
        </dl>
        <div className="border-t border-line pt-6">
          <PriceLines lines={paidLines(trip)} total={trip.totalPrice} />
        </div>
        <p className="mt-6 text-sm text-muted">
          {site.name} is a demo project. This payment was made in test mode, so
          no real money was charged.
        </p>
      </div>
    </div>
  );
};

export default Receipt;
