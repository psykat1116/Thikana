"use client";
import Link from "next/link";
import { useState } from "react";

import { User } from "@/types/User";
import Heading from "@/components/Heading";
import { canReview } from "@/libs/reviews";
import Container from "@/components/Container";
import { TripReservation } from "@/types/Listing";
import Button, { buttonClass } from "@/components/Button";
import ReviewModal from "@/components/modals/ReviewModal";
import ListingCard from "@/components/listings/ListingCard";
import ListingGrid from "@/components/listings/ListingGrid";

interface TripsClientProps {
  currentUser: User | null;
  reservations: TripReservation[];
}

const TripsClient: React.FC<TripsClientProps> = ({
  currentUser,
  reservations,
}) => {
  const [reviewing, setReviewing] = useState<TripReservation | null>(null);

  return (
    <Container>
      <div className="pb-6 pt-10">
        <Heading
          as="h1"
          title="Trips"
          subtitle="Where you've been and where you're going."
        />
      </div>
      <ListingGrid>
        {reservations.map((reservation) => (
          <ListingCard
            key={reservation.id}
            data={reservation.listing}
            href={`/trips/${reservation.id}`}
            currentUser={currentUser}
            reservation={reservation}
          >
            <Link
              href={`/trips/${reservation.id}`}
              className={buttonClass({ outline: true, small: true })}
            >
              Trip details
            </Link>
            {canReview(reservation.endDate) &&
              reservation.listing.userId !== currentUser?.id && (
                <Button
                  outline
                  small
                  label={
                    reservation.review ? "Edit your review" : "Write a review"
                  }
                  onClick={() => setReviewing(reservation)}
                />
              )}
          </ListingCard>
        ))}
      </ListingGrid>
      {reviewing && (
        <ReviewModal
          reservation={reviewing}
          onClose={() => setReviewing(null)}
        />
      )}
    </Container>
  );
};

export default TripsClient;
