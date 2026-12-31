"use client";
import { useState } from "react";
import toast from "react-hot-toast";

import Modal from "@/components/modals/Modal";
import { MAX_LIST_NAME } from "@/constant/wishlists";

interface ListNameModalProps {
  title: string;
  actionLabel: string;
  initialName?: string;
  onSave: (name: string) => Promise<unknown>;
  onClose: () => void;
}

const ListNameModal: React.FC<ListNameModalProps> = ({
  title,
  actionLabel,
  initialName = "",
  onSave,
  onClose,
}) => {
  const [name, setName] = useState(initialName);
  const [isLoading, setIsLoading] = useState(false);

  const onSubmit = async () => {
    setIsLoading(true);
    try {
      await onSave(name);
      onClose();
    } catch (error: any) {
      toast.error(error.response?.data?.error ?? error.message);
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen
      title={title}
      actionLabel={actionLabel}
      disabled={isLoading}
      onClose={onClose}
      onSubmit={onSubmit}
      body={
        <div>
          <label htmlFor="list-name" className="mb-2 block font-medium">
            Name
          </label>
          <input
            id="list-name"
            value={name}
            autoComplete="off"
            maxLength={MAX_LIST_NAME}
            placeholder="For example: Summer"
            onChange={(event) => setName(event.target.value)}
            className="h-12 w-full rounded-xl border border-neutral-400 px-4 outline-hidden transition placeholder:text-muted focus:border-ink focus:ring-1 focus:ring-ink"
          />
        </div>
      }
    />
  );
};

export default ListNameModal;
