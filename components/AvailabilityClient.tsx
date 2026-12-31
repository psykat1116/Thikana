"use client";
import axios from "axios";
import Link from "next/link";
import { useState } from "react";
import toast from "react-hot-toast";
import { Range } from "react-date-range";
import { useMediaQuery } from "usehooks-ts";
import { useRouter } from "next/navigation";
import { addDays, format, subDays } from "date-fns";

import Button from "@/components/Button";
import Heading from "@/components/Heading";
import { localDay, takenNights } from "@/libs/dates";
import Container from "@/components/Container";
import Calendar from "@/components/inputs/Calendar";

interface Period {
  id: string;
  startDate: Date;
  endDate: Date;
}

interface AvailabilityClientProps {
  listing: { id: string; title: string };
  booked: Period[];
  blocked: Period[];
}

const empty: Range = { key: "selection" };

const span = (first: Date, last: Date) =>
  first.getTime() === last.getTime()
    ? format(first, "d MMM yyyy")
    : `${format(first, "d MMM")} – ${format(last, "d MMM yyyy")}`;

const AvailabilityClient: React.FC<AvailabilityClientProps> = ({
  listing,
  booked,
  blocked,
}) => {
  const router = useRouter();
  const [range, setRange] = useState<Range>(empty);
  const [isLoading, setIsLoading] = useState(false);
  const isWide = useMediaQuery("(min-width: 768px)", {
    initializeWithValue: false,
  });
  const { startDate, endDate } = range;
  const url = `/api/listing/${listing.id}/blocks`;

  const run = async (request: () => Promise<unknown>, message: string) => {
    setIsLoading(true);
    try {
      await request();
      toast.success(message);
      setRange(empty);
      router.refresh();
    } catch (error: any) {
      toast.error(error.response?.data?.error ?? error.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Container>
      <div className="mx-auto max-w-[850px] pt-10">
        <Link
          href="/properties"
          className="inline-flex min-h-11 items-center text-sm font-semibold underline"
        >
          Your listings
        </Link>
        <Heading
          as="h1"
          title="Calendar"
          subtitle={`${listing.title}: choose the days when guests can’t book.`}
        />
        <div className="-mx-3 mt-6">
          <Calendar
            months={isWide ? 2 : 1}
            value={range}
            disabledDates={takenNights([...booked, ...blocked])}
            onChange={(value) => setRange(value.selection)}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-card bg-surface p-5">
          <p aria-live="polite">
            {startDate && endDate
              ? `Close ${span(startDate, endDate)}`
              : "Pick one day, or the first and last day. Crossed-out days are booked or closed."}
          </p>
          <div className="w-44">
            <Button
              label="Close these days"
              disabled={isLoading || !startDate}
              onClick={() =>
                run(
                  () =>
                    axios.post(url, {
                      startDate,
                      // Saved like a stay: the end is the first open day
                      endDate: addDays(endDate!, 1),
                    }),
                  "Days closed"
                )
              }
            />
          </div>
        </div>

        <h2 className="mt-10 text-[22px] font-semibold tracking-tight">
          Closed by you
        </h2>
        {blocked.length === 0 && (
          <p className="mt-2 text-muted">No closed days yet.</p>
        )}
        <ul className="mt-2 divide-y divide-line">
          {blocked.map(({ id, startDate, endDate }) => (
            <li key={id} className="flex items-center justify-between gap-4 py-3">
              <span suppressHydrationWarning>
                {span(localDay(startDate), subDays(localDay(endDate), 1))}
              </span>
              <span className="w-28">
                <Button
                  small
                  outline
                  label="Open again"
                  disabled={isLoading}
                  onClick={() =>
                    run(() => axios.delete(`${url}/${id}`), "Days are open again")
                  }
                />
              </span>
            </li>
          ))}
        </ul>

        {booked.length > 0 && (
          <>
            <h2 className="mt-10 text-[22px] font-semibold tracking-tight">
              Booked by guests
            </h2>
            <ul className="mt-2 divide-y divide-line">
              {booked.map(({ id, startDate, endDate }) => (
                <li key={id} className="py-3" suppressHydrationWarning>
                  {span(localDay(startDate), localDay(endDate))}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </Container>
  );
};

export default AvailabilityClient;
