"use client";
import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { format } from "date-fns";
import { useRouter } from "next/navigation";
import { FiCalendar, FiExternalLink, FiFileText } from "react-icons/fi";

import Map from "@/components/LazyMap";
import Avatar from "@/components/Avatar";
import { dayNumber, localDay } from "@/libs/dates";
import { photosOf } from "@/libs/photos";
import { placeName } from "@/libs/places";
import { canReview } from "@/libs/reviews";
import { paidLines } from "@/libs/pricing";
import Container from "@/components/Container";
import useCountries from "@/hook/useCountries";
import PriceLines from "@/components/PriceLines";
import type { Trip } from "@/actions/getTrip";
import { canCancel } from "@/libs/cancellation";
import PaymentDetails from "@/components/PaymentDetails";
import Button, { buttonClass } from "@/components/Button";
import CancelModal from "@/components/modals/CancelModal";
import ReviewModal from "@/components/modals/ReviewModal";
import { formatHour, RULES } from "@/constant/houseRules";

const statusOf = (start: Date, end: Date) => {
  const today = dayNumber(new Date(new Date().setHours(0, 0, 0, 0)));
  const days = dayNumber(start) - today;
  if (days > 1) return `In ${days} days`;
  if (days === 1) return "Tomorrow";
  if (days === 0) return "Today";
  return dayNumber(end) >= today ? "Happening now" : "Completed";
};

const TripClient = ({ trip, pin }: { trip: Trip; pin: number[] }) => {
  const router = useRouter();
  const { getByValue } = useCountries();
  const [isCancelling, setIsCancelling] = useState(false);
  const [isReviewing, setIsReviewing] = useState(false);
  const { listing, startDate, endDate } = trip;
  const country = getByValue(listing.locationValue);
  const hasPin = pin.length === 2;

  const dates = [
    ["Check-in", startDate, listing.checkInTime, "from"],
    ["Checkout", endDate, listing.checkOutTime, "by"],
  ] as const;
  const rules = RULES.map(({ key, yes, no }) => {
    const allowed = listing[key];
    return allowed === null ? "" : allowed ? yes : no;
  }).filter(Boolean);

  return (
    <Container>
      <div className="mx-auto max-w-[1120px] pt-10">
        <Link
          href="/trips"
          className="inline-flex min-h-11 items-center text-sm font-semibold underline"
        >
          All trips
        </Link>
        <h1 className="text-3xl font-semibold tracking-tight">
          {listing.title}
        </h1>
        <p className="mt-1 text-muted" suppressHydrationWarning>
          {placeName(listing.city, country?.label)} ·{" "}
          {statusOf(startDate, endDate)}
        </p>
        <div className="mt-6 grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="min-w-0 divide-y divide-line *:py-8 *:first:pt-0">
            <section>
              <Link
                href={`/listing/${listing.id}`}
                className="relative block aspect-video overflow-hidden rounded-card bg-neutral-200"
              >
                <Image
                  src={photosOf(listing)[0]}
                  alt={`Open ${listing.title}`}
                  fill
                  priority
                  sizes="(min-width: 1024px) 700px, 100vw"
                  className="object-cover"
                />
              </Link>
              <dl className="mt-6 grid grid-cols-2 divide-x divide-line">
                {dates.map(([label, date, time, word]) => (
                  <div key={label} className="px-6 first:pl-0">
                    <dt className="text-sm text-muted">{label}</dt>
                    <dd suppressHydrationWarning>
                      <span className="block text-lg font-semibold">
                        {format(localDay(date), "EEE, d MMM yyyy")}
                      </span>
                      {time && `${word} ${formatHour(time)}`}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
            <section>
              <h2 className="text-[22px] font-semibold tracking-tight">
                Getting there
              </h2>
              <div className="mt-4">
                <Map
                  center={hasPin ? pin : country?.latlng}
                  zoom={hasPin ? 15 : 4}
                  pin={pin}
                />
              </div>
              {hasPin ? (
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${pin.join()}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex min-h-11 items-center gap-2 font-semibold underline"
                >
                  Open in Google Maps <FiExternalLink aria-hidden />
                </a>
              ) : (
                <p className="mt-3 text-sm text-muted">
                  The host hasn’t marked the exact location yet.
                </p>
              )}
            </section>
            {rules.length > 0 && (
              <section>
                <h2 className="text-[22px] font-semibold tracking-tight">
                  House rules
                </h2>
                <ul className="mt-3 flex flex-col gap-2">
                  {rules.map((rule) => (
                    <li key={rule}>{rule}</li>
                  ))}
                </ul>
              </section>
            )}
            <section className="flex items-center gap-4">
              <Avatar
                src={listing.user.image}
                name={listing.user.name}
                size={48}
              />
              <h2 className="font-semibold">Hosted by {listing.user.name}</h2>
            </section>
          </div>
          <aside className="flex flex-col gap-3 lg:sticky lg:top-28 lg:self-start">
            <div className="mb-2 rounded-card border border-line p-6 shadow-float">
              <h2 className="mb-4 font-semibold">What you paid</h2>
              <PriceLines lines={paidLines(trip)} total={trip.totalPrice} />
            </div>
            {canReview(endDate) && (
              <Button
                label={trip.review ? "Edit your review" : "Write a review"}
                onClick={() => setIsReviewing(true)}
              />
            )}
            <a
              href={`/trips/${trip.id}/calendar`}
              download="trip.ics"
              className={`${buttonClass({ outline: true, small: true })} gap-2`}
            >
              <FiCalendar aria-hidden /> Add to calendar
            </a>
            <Link
              href={`/trips/${trip.id}/receipt`}
              className={`${buttonClass({ outline: true, small: true })} gap-2`}
            >
              <FiFileText aria-hidden /> Receipt
            </Link>
            {trip.payment && <PaymentDetails reservationId={trip.id} />}
            {canCancel(startDate) && (
              <Button
                small
                outline
                label="Cancel reservation"
                onClick={() => setIsCancelling(true)}
              />
            )}
          </aside>
        </div>
      </div>
      {isCancelling && (
        <CancelModal
          reservation={trip}
          onClose={() => setIsCancelling(false)}
          onCancelled={() => router.push("/trips")}
        />
      )}
      {isReviewing && (
        <ReviewModal reservation={trip} onClose={() => setIsReviewing(false)} />
      )}
    </Container>
  );
};

export default TripClient;
