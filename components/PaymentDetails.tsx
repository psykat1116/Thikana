"use client";
import axios from "axios";
import { useState } from "react";
import toast from "react-hot-toast";

import Button from "@/components/Button";
import { usePaymentModal } from "@/hook/usePaymentModal";

interface PaymentDetailsProps {
  reservationId: string;
}

const PaymentDetails: React.FC<PaymentDetailsProps> = ({ reservationId }) => {
  const [loading, setLoading] = useState(false);
  const { onOpen } = usePaymentModal();

  const handleShow = async () => {
    setLoading(true);
    await axios
      .get(`/api/payment/${reservationId}`)
      .then((res) => {
        onOpen(res.data);
      })
      .catch((error) => {
        toast.error(error.message);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  return (
    <Button
      outline
      disabled={loading}
      small
      label="Payment details"
      onClick={handleShow}
    />
  );
};

export default PaymentDetails;
