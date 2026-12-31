"use client";
import axios from "axios";
import { useState } from "react";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import { Reservation } from "@prisma/client";
import { Listing } from "@/types/Listing";

import { formatPrice } from "@/libs/format";
import Modal from "@/components/modals/Modal";
import { isRefundable, REFUND_HOURS } from "@/libs/cancellation";

interface CancelModalProps {
  reservation: Reservation & { listing: Listing };
  byHost?: boolean;
  onCancelled?: () => void;
  onClose: () => void;
}

const CancelModal: React.FC<CancelModalProps> = ({
  reservation,
  byHost,
  onCancelled,
  onClose,
}) => {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const amount = formatPrice(reservation.totalPrice);

  const onConfirm = async () => {
    setIsLoading(true);
    try {
      const { data } = await axios.delete(
        `/api/reservations/${reservation.id}`
      );
      toast.success(
        data.refunded
          ? `Reservation cancelled. ${amount} is being refunded.`
          : "Reservation cancelled"
      );
      onClose();
      if (onCancelled) onCancelled();
      else router.refresh();
    } catch (error: any) {
      toast.error(error.response?.data?.error ?? error.message);
      setIsLoading(false);
    }
  };

  let message = `You'll get a full refund of ${amount}.`;
  if (byHost) {
    message = `The guest will get a full refund of ${amount}.`;
  } else if (!isRefundable(reservation.startDate)) {
    message = `Check-in is less than ${REFUND_HOURS} hours away, so you won't get a refund.`;
  }

  return (
    <Modal
      isOpen
      title="Cancel reservation"
      disabled={isLoading}
      onClose={onClose}
      onSubmit={onConfirm}
      actionLabel="Cancel reservation"
      secondaryLabel="Keep it"
      secondaryAction={onClose}
      body={
        <div>
          <p className="text-lg font-semibold">
            Cancel the stay at {reservation.listing.title}?
          </p>
          <p className="mt-2 text-muted">{message}</p>
        </div>
      }
    />
  );
};

export default CancelModal;
