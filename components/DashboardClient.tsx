"use client";
import Link from "next/link";
import { format } from "date-fns";

import Avatar from "@/components/Avatar";
import Rating from "@/components/Rating";
import Heading from "@/components/Heading";
import Container from "@/components/Container";
import { localDay } from "@/libs/dates";
import { formatRating } from "@/libs/reviews";
import { formatPrice, plural } from "@/libs/format";
import EarningsChart from "@/components/EarningsChart";
import type { Dashboard } from "@/actions/getDashboard";

const DashboardClient = ({ data }: { data: Dashboard }) => {
  const { rating, upcoming, upcomingCount, places } = data;
  const tiles = [
    ["Earned", formatPrice(data.earned), "in the last 12 months"],
    ["Booked ahead", formatPrice(data.ahead), "stays that haven’t started"],
    [
      "Occupancy",
      `${Math.round(data.occupancy * 100)}%`,
      "of nights in the last 90 days",
    ],
    [
      "Rating",
      rating ? `${formatRating(rating.average)} ★` : "–",
      rating ? `from ${plural(rating.count, "review")}` : "no reviews yet",
    ],
  ];

  return (
    <Container>
      <div className="mx-auto max-w-[1120px] pt-10">
        <Heading
          as="h1"
          title="Dashboard"
          subtitle="How your places are doing."
        />
        <dl className="stagger mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {tiles.map(([label, value, note]) => (
            <div key={label} className="rounded-card bg-surface p-5">
              <dt className="text-sm text-muted">{label}</dt>
              <dd>
                <span className="mt-1 block text-2xl font-semibold tracking-tight">
                  {value}
                </span>
                <span className="text-sm text-muted">{note}</span>
              </dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <EarningsChart months={data.months} />
          <section className="rounded-card border border-line p-6">
            <h2 className="font-semibold">Upcoming guests</h2>
            {upcoming.length === 0 && (
              <p className="mt-2 text-muted">Nobody has booked ahead yet.</p>
            )}
            <ul className="mt-2 divide-y divide-line">
              {upcoming.map(({ id, guest, title, startDate, endDate }) => (
                <li key={id} className="flex items-center gap-3 py-3">
                  <Avatar src={guest.image} name={guest.name} size={40} />
                  <div className="min-w-0 text-sm">
                    <p className="truncate font-semibold">
                      {guest.name ?? "Guest"}
                    </p>
                    <p className="truncate text-muted">{title}</p>
                    <p suppressHydrationWarning>
                      {format(localDay(startDate), "d MMM")} –{" "}
                      {format(localDay(endDate), "d MMM yyyy")}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            {upcomingCount > upcoming.length && (
              <Link
                href="/reservation"
                className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold underline"
              >
                See all {upcomingCount}
              </Link>
            )}
          </section>
        </div>
        <section className="mt-10">
          <h2 className="text-[22px] font-semibold tracking-tight">
            Your places
          </h2>
          <p className="mt-1 text-sm text-muted">Last 12 months</p>
          <div className="mt-3">
            <table className="w-full text-left">
              <thead className="text-sm text-muted">
                <tr>
                  <th className="py-2 font-medium">Place</th>
                  <th className="py-2 text-right font-medium">Stays</th>
                  <th className="py-2 text-right font-medium max-sm:hidden">Rating</th>
                  <th className="py-2 text-right font-medium">Earned</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line tabular-nums">
                {places.map(({ id, title, stays, rating, earned }) => (
                  <tr key={id}>
                    <td className="max-w-0 truncate py-3 pr-4">
                      <Link
                        href={`/listing/${id}`}
                        className="font-medium hover:underline"
                      >
                        {title}
                      </Link>
                    </td>
                    <td className="w-16 py-3 text-right">{stays}</td>
                    <td className="w-20 py-3 text-right max-sm:hidden">
                      <span className="inline-flex">
                        {rating ? <Rating rating={rating} /> : "–"}
                      </span>
                    </td>
                    <td className="w-28 py-3 text-right font-medium">
                      {formatPrice(earned)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </Container>
  );
};

export default DashboardClient;
