"use client";
import { format } from "date-fns";
import { useState } from "react";
import { FaStar } from "react-icons/fa";

import Avatar from "@/components/Avatar";
import Button from "@/components/Button";
import Rating from "@/components/Rating";
import { ASPECTS, formatRating } from "@/libs/reviews";
import ReviewReply from "@/components/listings/ReviewReply";
import { PublicReview, RatingSummary } from "@/types/Listing";

interface ListingReviewsProps {
  reviews: PublicReview[];
  rating?: RatingSummary;
  isHost: boolean;
}

const FIRST = 6;

const ListingReviews: React.FC<ListingReviewsProps> = ({
  reviews,
  rating,
  isHost,
}) => {
  const [showAll, setShowAll] = useState(false);
  // Only the parts at least one guest has rated
  const aspects = ASPECTS.map(({ key, label }) => {
    const stars = reviews.flatMap((review) => review[key] ?? []);
    const sum = stars.reduce((total, value) => total + value, 0);
    return { label, average: stars.length ? sum / stars.length : 0 };
  }).filter(({ average }) => average > 0);
  const visible = showAll ? reviews : reviews.slice(0, FIRST);

  return (
    <section id="reviews" className="mt-2 scroll-mt-28 border-t border-line py-8">
      <h2 className="text-[22px] font-semibold tracking-tight">
        {rating ? <Rating rating={rating} withCount /> : "No reviews yet"}
      </h2>
      {!rating && (
        <p className="mt-1 text-muted">
          Guests can write one after their stay.
        </p>
      )}
      {rating && (
        <div className="mt-5 flex flex-wrap items-center gap-x-16 gap-y-6">
        <dl className="flex w-full max-w-sm flex-col gap-1.5 text-sm">
          {[5, 4, 3, 2, 1].map((star) => {
            const count = reviews.filter((r) => r.rating === star).length;
            return (
              <div key={star} className="flex items-center gap-3">
                <dt className="w-12 shrink-0">
                  {star} {star === 1 ? "star" : "stars"}
                </dt>
                <dd className="flex flex-1 items-center gap-3">
                  <span className="h-1 flex-1 overflow-hidden rounded-full bg-neutral-200">
                    <span
                      className="block h-full bg-ink"
                      style={{ width: `${(count / reviews.length) * 100}%` }}
                    />
                  </span>
                  <span className="w-6 text-right tabular-nums">{count}</span>
                </dd>
              </div>
            );
          })}
        </dl>
          {aspects.length > 0 && (
            <dl className="flex divide-x divide-line">
              {aspects.map(({ label, average }) => (
                <div
                  key={label}
                  className="flex flex-col-reverse justify-end px-6 first:pl-0"
                >
                  <dt className="text-sm text-muted">{label}</dt>
                  <dd className="text-xl font-semibold tabular-nums">
                    {formatRating(average)}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      )}
      <ul className="mt-8 grid gap-x-16 gap-y-8 md:grid-cols-2">
        {visible.map((review, index) => (
          <li
            key={review.id}
            className={`min-w-0 ${index >= FIRST ? "animate-rise" : ""}`}
          >
            <div className="flex items-center gap-3">
              <Avatar src={review.user.image} name={review.user.name} size={44} />
              <div>
                <h3 className="font-semibold">{review.user.name ?? "Guest"}</h3>
                <p className="text-sm text-muted" suppressHydrationWarning>
                  {format(new Date(review.createdAt), "MMMM yyyy")}
                </p>
              </div>
            </div>
            <div
              role="img"
              aria-label={`${review.rating} out of 5 stars`}
              className="mt-3 flex gap-0.5"
            >
              {[1, 2, 3, 4, 5].map((star) => (
                <FaStar
                  key={star}
                  size={12}
                  className={star <= review.rating ? "" : "text-neutral-300"}
                />
              ))}
            </div>
            <p className="mt-1.5 whitespace-pre-line break-words leading-6">
              {review.comment}
            </p>
            <ReviewReply review={review} isHost={isHost} />
          </li>
        ))}
      </ul>
      {!showAll && reviews.length > FIRST && (
        <div className="mt-8 max-w-60">
          <Button
            outline
            label={`Show all ${reviews.length} reviews`}
            onClick={() => setShowAll(true)}
          />
        </div>
      )}
    </section>
  );
};

export default ListingReviews;
