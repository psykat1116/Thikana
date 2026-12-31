"use client";
import axios from "axios";
import { useState } from "react";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";

import Modal from "@/components/modals/Modal";

interface DeleteListingModalProps {
  listing: { id: string; title: string };
  onClose: () => void;
}

const DeleteListingModal: React.FC<DeleteListingModalProps> = ({
  listing,
  onClose,
}) => {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const onConfirm = async () => {
    setIsLoading(true);
    try {
      await axios.delete(`/api/listing/${listing.id}`);
      toast.success("Listing deleted");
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
      title="Delete listing"
      disabled={isLoading}
      onClose={onClose}
      onSubmit={onConfirm}
      actionLabel="Delete listing"
      secondaryLabel="Keep it"
      secondaryAction={onClose}
      body={
        <div>
          <p className="break-words text-lg font-semibold">
            Delete “{listing.title}”?
          </p>
          <p className="mt-2 text-muted">
            Its reviews and past bookings are deleted too. This can’t be undone.
          </p>
        </div>
      }
    />
  );
};

export default DeleteListingModal;
