"use client";
import { formatPrice } from "@/libs/format";
import Modal from "@/components/modals/Modal";
import { usePaymentModal } from "@/hook/usePaymentModal";

const PaymentModal = () => {
  const { open, onClose, data } = usePaymentModal();

  const rows = data
    ? [
        ["Payment ID", data.id],
        ["Amount", formatPrice(Number(data.amount) / 100)],
        ["Currency", data.currency],
        ["Status", data.status],
        ["Method", data.method],
        ["Email", data.email],
        ["Date", new Date(data.created_at * 1000).toLocaleString("en-IN")],
      ]
    : [];

  const bodyContent = (
    <dl className="divide-y divide-neutral-200">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-6 py-3">
          <dt className="text-muted">{label}</dt>
          <dd className="min-w-0 break-words text-right font-medium">{value}</dd>
        </div>
      ))}
    </dl>
  );

  return (
    <Modal
      onClose={onClose}
      isOpen={open}
      actionLabel="Close"
      onSubmit={onClose}
      title="Payment details"
      body={bodyContent}
    />
  );
};

export default PaymentModal;
