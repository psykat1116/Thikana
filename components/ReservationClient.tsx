"use client";
import { useState } from "react";
import { Reservation } from "@prisma/client";
import { Listing } from "@/types/Listing";
import { User } from "@/types/User";

import { canCancel } from "@/libs/cancellation";
import CancelModal from "@/components/modals/CancelModal";
import Heading from "@/components/Heading";
import Container from "@/components/Container";
import ListingGrid from "@/components/listings/ListingGrid";
import ListingCard from "@/components/listings/ListingCard";

interface ReservationClientProps {
  reservation: (Reservation & { listing: Listing })[];
  currentUser?: User | null;
}

const ReservationClient: React.FC<ReservationClientProps> = ({
  reservation,
  currentUser,
}) => {
  const [cancelling, setCancelling] = useState<
    (Reservation & { listing: Listing }) | null
  >(null);

  return (
    <Container>
      <div className="pb-6 pt-10">
        <Heading
          as="h1"
          title="Reservations"
          subtitle="Bookings on your places."
        />
      </div>
      <ListingGrid>
        {reservation.map((item) => (
          <ListingCard
            key={item.id}
            data={item.listing}
            reservation={item}
            currentUser={currentUser}
            onAction={
                  canCancel(item.startDate)
                    ? () => setCancelling(item)
                    : undefined
                }
            actionLabel="Cancel reservation"
          />
        ))}
      </ListingGrid>
      {cancelling && (
        <CancelModal byHost
          reservation={cancelling}
          onClose={() => setCancelling(null)}
        />
      )}
    </Container>
  );
};

export default ReservationClient;
