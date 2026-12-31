"use client";
import axios from "axios";
import Link from "next/link";
import toast from "react-hot-toast";
import { Range } from "react-date-range";
import { useRouter } from "next/navigation";
import { Reservation } from "@prisma/client";
import { CoHostProfile, Host, User } from "@/types/User";
import {
  HostStats,
  ListingPin,
  PublicReview,
  RatedListing,
} from "@/types/Listing";
import { useEffect, useRef, useState } from "react";
import { differenceInCalendarDays } from "date-fns";

import { site } from "@/constant/site";
import { localDay, takenNights } from "@/libs/dates";
import { priceStay } from "@/libs/pricing";
import { rememberVisit } from "@/libs/recent";
import { photosOf } from "@/libs/photos";
import Button from "@/components/Button";
import Container from "@/components/Container";
import { formatPrice, plural } from "@/libs/format";
import { placeName } from "@/libs/places";
import Reveal from "@/components/Reveal";
import useCountries from "@/hook/useCountries";
import useLoginModal from "@/hook/useLoginModal";
import useOrderKey from "@/hook/useOrderKey";
import ListingInfo from "@/components/listings/ListingInfo";
import ListingHead from "@/components/listings/ListingHead";
import ListingRow from "@/components/listings/ListingRow";
import ListingCard from "@/components/listings/ListingCard";
import ListingHost from "@/components/listings/ListingHost";
import ListingDates from "@/components/listings/ListingDates";
import ListingThingsToKnow from "@/components/listings/ListingThingsToKnow";
import ListingReviews from "@/components/listings/ListingReviews";
import ListingReservation from "@/components/listings/ListingReservation";

interface CustomWindow extends Window {
  Razorpay: any;
}

declare const window: CustomWindow;

const InitialDateRange: Range = { key: "selection" };

interface ListingClientProps {
  listing: RatedListing & { user: Host };
  reviews: PublicReview[];
  hostStats: HostStats;
  coHosts: CoHostProfile[];
  similar: RatedListing[];
  location: ListingPin;
  currentUser: User | null;
  bookedDates?: Pick<Reservation, "startDate" | "endDate">[];
}

const ListingClient: React.FC<ListingClientProps> = ({
  listing,
  reviews,
  hostStats,
  coHosts,
  similar,
  location,
  currentUser,
  bookedDates = [],
}) => {
  const router = useRouter();

  useEffect(() => rememberVisit(listing.id), [listing.id]);
  const { getByValue } = useCountries();
  const { onOpen } = useLoginModal();
  const orderKey = useOrderKey();
  const [isLoaded, setIsLoaded] = useState(false);
  const [dateRange, setDateRange] = useState<Range>(InitialDateRange);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const bookingCard = useRef<HTMLDivElement>(null);

  const nights =
    dateRange.startDate && dateRange.endDate
      ? differenceInCalendarDays(dateRange.endDate, dateRange.startDate)
      : 0;
  const quote = nights
    ? priceStay(listing, dateRange.startDate!, dateRange.endDate!)
    : undefined;

  // While choosing a checkout day, the next guest's arrival is the last option
  const checkIn = nights ? undefined : dateRange.startDate;
  const lastCheckout = checkIn
    ? bookedDates
        .map((booking) => localDay(booking.startDate))
        .filter((day) => day > checkIn)
        .sort((a, b) => a.getTime() - b.getTime())[0]
    : undefined;

  const disabledDates = takenNights(bookedDates).filter(
    (day) => day.getTime() !== lastCheckout?.getTime()
  );

  const handleReserve = async ({
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    }: {
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
    }) => {
      await axios
        .post("/api/reservations", {
          razorpay_order_id,
          razorpay_payment_id,
          razorpay_signature,
        })
        .then(() => {
          orderKey.forget();
          toast.success("Payment received. Your stay is booked.");
          setDateRange(InitialDateRange);
          router.push("/trips");
        })
        .catch((error) => {
          orderKey.onError(error);
          toast.error(error.response?.data?.error ?? error.message, {
            duration: 10000,
          });
          router.refresh();
        })
        .finally(() => {
          setIsLoaded(false);
        });
  };

  const onCreateReservation = async () => {
    // Without dates the button asks for them first
    if (!nights) {
      setIsCalendarOpen(true);
      bookingCard.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      return;
    }
    if (!currentUser) {
      onOpen();
      return;
    }
    setIsLoaded(true);

    let order;
    try {
      const { startDate, endDate } = dateRange;
      order = await axios.post(
        "/api/order",
        { listingId: listing.id, startDate, endDate },
        {
          headers: {
            "Idempotency-Key": orderKey.keyFor(
              `${startDate!.getTime()}-${endDate!.getTime()}`
            ),
          },
        }
      );
    } catch (error: any) {
      orderKey.onError(error);
      toast.error(
        error.response?.data?.error ??
          "Could not start the payment. Please try again."
      );
      // Someone may have booked these dates since the page loaded
      router.refresh();
      setIsLoaded(false);
      return;
    }

    var options = {
      key: order.data.key,
      amount: order.data.amount,
      currency: "INR",
      name: site.name,
      desscription: "Test Transaction",
      image: `${site.url}/logo.png`,
      order_id: order.data.id,
      handler: async (response: any) => {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
          response;
        await handleReserve({
          razorpay_order_id,
          razorpay_payment_id,
          razorpay_signature,
        });
      },
      prefill: {
        name: currentUser.name,
        email: currentUser.email,
        contact: "+919999999999",
      },
      notes: {
        address: "Demo Address",
      },
      modal: {
        ondismiss: () => setIsLoaded(false),
      },
      theme: {
        color: "#ff385c",
      },
    };

    var rzp1 = new window.Razorpay(options);
    rzp1.on("payment.failed", function (response: any) {
      toast.error(response.error.description);
      setIsLoaded(false);
    });

    rzp1.open();
  };

  const onChangeDate = (value: Range) => {
    setDateRange(value);
    // The first click sets both ends to the same day; close once a stay is picked
    if (
      value.startDate &&
      value.endDate &&
      differenceInCalendarDays(value.endDate, value.startDate) > 0
    ) {
      setIsCalendarOpen(false);
    }
  };

  const needsDetails =
    currentUser?.id === listing.userId &&
    !(listing.amenities.length && listing.beds && listing.checkInTime && location.pin.length);
  const actionLabel = nights ? "Reserve" : "Check availability";

  return (
    <Container className="md:pt-6">
      <div className="mx-auto max-w-[1120px]">
        {needsDetails && (
          <p className="mb-6 mt-6 rounded-2xl bg-surface p-4 text-sm md:mt-0">
            Only you can see this: guests like to know the amenities, beds,
            check-in times and exact location.{" "}
            <Link
              href={`/properties/${listing.id}`}
              className="font-semibold underline"
            >
              Add details
            </Link>
          </p>
        )}
        <ListingHead
          id={listing.id}
          title={listing.title}
          photos={photosOf(listing)}
          currentUser={currentUser}
          rating={listing.rating}
          details={[
            placeName(
              listing.city,
              getByValue(listing.locationValue)?.label
            ),
            plural(listing.roomCount, "room"),
          ].join(" · ")}
        />
        <div className="mt-6 grid gap-x-20 md:mt-8 md:grid-cols-[1fr_minmax(320px,372px)]">
          <ListingInfo listing={listing} location={location}>
            <ListingDates
              nights={nights}
              dateRange={dateRange}
              disabledDates={disabledDates}
              lastCheckout={lastCheckout}
              onChangeDate={onChangeDate}
              onClear={() => setDateRange(InitialDateRange)}
            />
          </ListingInfo>
          <div>
            <div ref={bookingCard} className="md:sticky md:top-28">
              <ListingReservation
                rates={listing}
                rating={listing.rating}
                quote={quote}
                isCalendarOpen={isCalendarOpen}
                onToggleCalendar={() => setIsCalendarOpen((open) => !open)}
                onChangeDate={onChangeDate}
                onSubmit={onCreateReservation}
                disabled={isLoaded}
                disabledDates={disabledDates}
                lastCheckout={lastCheckout}
                dateRange={dateRange}
              />
            </div>
          </div>
        </div>
        <Reveal>
          <ListingReviews
            reviews={reviews}
            rating={listing.rating}
            isHost={currentUser?.id === listing.userId}
          />
        </Reveal>
        <Reveal>
          <ListingHost
            host={listing.user}
            stats={hostStats}
            coHosts={coHosts}
            isOwner={currentUser?.id === listing.userId}
          />
        </Reveal>
        <Reveal>
          <ListingThingsToKnow listing={listing} />
        </Reveal>
        {similar.length > 0 && (
          <Reveal className="border-t border-line py-8">
            <ListingRow title="More places you might like">
              {similar.map((item) => (
                <ListingCard
                  key={item.id}
                  data={item}
                  currentUser={currentUser}
                />
              ))}
            </ListingRow>
          </Reveal>
        )}
      </div>
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 border-t border-line bg-white px-6 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
        <p className="text-sm">
          <span className="block text-base font-semibold">
            {formatPrice(quote ? quote.total : listing.price)}
          </span>
          {nights ? `for ${plural(nights, "night")}` : "per night"}
        </p>
        <div className="w-44">
          <Button
            disabled={isLoaded}
            label={actionLabel}
            onClick={onCreateReservation}
          />
        </div>
      </div>
    </Container>
  );
};

export default ListingClient;
