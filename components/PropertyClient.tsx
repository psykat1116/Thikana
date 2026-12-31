"use client";
import Link from "next/link";
import { useState } from "react";
import { RatedListing } from "@/types/Listing";
import { User } from "@/types/User";

import { buttonClass } from "@/components/Button";
import Container from "@/components/Container";
import Heading from "@/components/Heading";
import DeleteListingModal from "@/components/modals/DeleteListingModal";
import ListingGrid from "@/components/listings/ListingGrid";
import ListingCard from "@/components/listings/ListingCard";

interface TripsClientProps {
  currentUser: User | null;
  listings: RatedListing[];
}

const PropertyClient: React.FC<TripsClientProps> = ({
  currentUser,
  listings,
}) => {
  const [deleting, setDeleting] = useState<RatedListing | null>(null);

  return (
    <Container>
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 pt-10">
        <Heading
          as="h1"
          title="Your listings"
          subtitle="The places you host."
        />
        <Link href="/dashboard" className="font-semibold underline">
          See your dashboard
        </Link>
      </div>
      <ListingGrid>
        {listings.map((listing) => {
          return (
            <ListingCard
              key={listing.id}
              data={listing}
              onAction={() => setDeleting(listing)}
              currentUser={currentUser}
              actionLabel="Delete listing"
            >
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href={`/properties/${listing.id}`}
                  className={buttonClass({ outline: true, small: true })}
                >
                  Edit
                </Link>
                <Link
                  href={`/properties/${listing.id}/calendar`}
                  className={buttonClass({ outline: true, small: true })}
                >
                  Calendar
                </Link>
              </div>
            </ListingCard>
          );
        })}
      </ListingGrid>
      {deleting && (
        <DeleteListingModal
          listing={deleting}
          onClose={() => setDeleting(null)}
        />
      )}
    </Container>
  );
};

export default PropertyClient;
