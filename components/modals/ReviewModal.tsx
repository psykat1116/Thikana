"use client";
import axios from "axios";
import { useState } from "react";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";

import Modal from "@/components/modals/Modal";
import { ASPECTS, MAX_COMMENT } from "@/libs/reviews";
import { TripReservation } from "@/types/Listing";
import StarInput from "@/components/inputs/StarInput";

interface ReviewModalProps {
  reservation: Pick<TripReservation, "id" | "review"> & {
    listing: { title: string };
  };
  onClose: () => void;
}

const ReviewModal: React.FC<ReviewModalProps> = ({ reservation, onClose }) => {
  const router = useRouter();
  const { review } = reservation;
  const [isLoading, setIsLoading] = useState(false);
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [aspects, setAspects] = useState<Record<string, number>>(
    Object.fromEntries(ASPECTS.map(({ key }) => [key, review?.[key] ?? 0]))
  );
  const [comment, setComment] = useState(review?.comment ?? "");

  const onSubmit = async () => {
    setIsLoading(true);
    try {
      await axios.post("/api/reviews", {
        reservationId: reservation.id,
        rating,
        comment,
        ...aspects,
      });
      toast.success(review ? "Review updated" : "Thanks for your review");
      onClose();
      router.refresh();
    } catch (error: any) {
      toast.error(error.response?.data?.error ?? error.message);
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen
      title={review ? "Edit your review" : "Write a review"}
      disabled={isLoading}
      onClose={onClose}
      onSubmit={onSubmit}
      actionLabel={review ? "Save review" : "Post review"}
      body={
        <div className="flex flex-col gap-6">
          <p className="text-lg font-semibold">
            How was your stay at {reservation.listing.title}?
          </p>
          <StarInput value={rating} onChange={setRating} />
          <div>
            <p className="mb-1 font-medium">More detail (optional)</p>
            {ASPECTS.map(({ key, label }) => (
              <StarInput
                key={key}
                small
                name={key}
                label={label}
                value={aspects[key]}
                onChange={(stars) => setAspects({ ...aspects, [key]: stars })}
              />
            ))}
          </div>
          <div>
            <label htmlFor="comment" className="mb-2 block font-medium">
              Your review
            </label>
            <textarea
              id="comment"
              rows={5}
              value={comment}
              maxLength={MAX_COMMENT}
              onChange={(e) => setComment(e.target.value)}
              className="w-full rounded-xl border border-neutral-400 p-4 outline-hidden transition focus:border-ink focus:ring-1 focus:ring-ink"
            />
            <p className="mt-1 text-sm text-muted">
              {comment.length}/{MAX_COMMENT}. Everyone can see your review, name
              and photo.
            </p>
          </div>
        </div>
      }
    />
  );
};

export default ReviewModal;
