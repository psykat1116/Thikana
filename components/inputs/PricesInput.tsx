"use client";
import { FiPlus, FiX } from "react-icons/fi";
import {
  Control,
  FieldErrors,
  FieldValues,
  useFieldArray,
  UseFormRegister,
} from "react-hook-form";

import Input from "@/components/inputs/Input";
import { MAX_DISCOUNTS, MAX_FEE_NAME, MAX_FEES } from "@/constant/prices";

interface PricesInputProps {
  control: Control<FieldValues>;
  register: UseFormRegister<FieldValues>;
  errors: FieldErrors;
  disabled?: boolean;
}

const RemoveButton = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button
    type="button"
    aria-label={label}
    onClick={onClick}
    className="flex size-11 shrink-0 items-center justify-center rounded-full transition hover:bg-surface"
  >
    <FiX size={18} />
  </button>
);

const AddButton = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button
    type="button"
    onClick={onClick}
    className="inline-flex min-h-11 items-center gap-2 self-start font-semibold underline"
  >
    <FiPlus aria-hidden /> {label}
  </button>
);

// Everything a host can charge or take off. Only the price per night is needed.
const PricesInput: React.FC<PricesInputProps> = ({
  control,
  register,
  errors,
  disabled,
}) => {
  const fees = useFieldArray({ control, name: "fees" });
  const discounts = useFieldArray({ control, name: "discounts" });
  const field = { register, errors, disabled };

  return (
    <div className="flex flex-col gap-8">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Input
            {...field}
            id="price"
            label="Price per night"
            type="number"
            formatPrice
            required
          />
        </div>
        <Input
          {...field}
          id="weekendPrice"
          label="Friday and Saturday nights (optional)"
          type="number"
          formatPrice
        />
        <Input
          {...field}
          id="cleaningFee"
          label="Cleaning fee per stay (optional)"
          type="number"
          formatPrice
        />
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="font-semibold">Other fees</legend>
        <p className="text-sm text-muted">
          For example breakfast or parking. Every guest pays them, and sees them
          before booking.
        </p>
        {fees.fields.map(({ id }, index) => (
          <div key={id} className="flex items-start gap-1">
            <div className="grid min-w-0 flex-1 grid-cols-2 gap-3 sm:grid-cols-[2fr_1fr_1fr]">
              <div className="col-span-2 sm:col-span-1">
                <Input
                  {...field}
                  id={`fees.${index}.name`}
                  label="Name"
                  autoComplete="off"
                  maxLength={MAX_FEE_NAME}
                  required
                />
              </div>
              <Input
                {...field}
                id={`fees.${index}.amount`}
                label="Amount"
                type="number"
                formatPrice
                required
              />
              <select
                {...register(`fees.${index}.perNight`)}
                aria-label="How often"
                disabled={disabled}
                className="h-14 w-full rounded-xl border border-neutral-400 bg-white px-3 outline-hidden transition focus:border-ink focus:ring-1 focus:ring-ink disabled:opacity-60"
              >
                <option value="false">per stay</option>
                <option value="true">per night</option>
              </select>
            </div>
            <span className="mt-1.5">
              <RemoveButton
                label={`Remove fee ${index + 1}`}
                onClick={() => fees.remove(index)}
              />
            </span>
          </div>
        ))}
        {fees.fields.length < MAX_FEES && (
          <AddButton
            label="Add a fee"
            onClick={() =>
              fees.append({ name: "", amount: "", perNight: "false" })
            }
          />
        )}
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="font-semibold">Discounts for longer stays</legend>
        <p className="text-sm text-muted">
          Taken off the nights, not off the fees. If a stay reaches several, the
          guest gets the biggest one.
        </p>
        {discounts.fields.map(({ id }, index) => (
          <div key={id} className="flex items-start gap-1">
            <div className="grid min-w-0 flex-1 grid-cols-2 gap-3">
              <Input
                {...field}
                id={`discounts.${index}.nights`}
                label="From nights"
                type="number"
                required
              />
              <Input
                {...field}
                id={`discounts.${index}.percent`}
                label="Discount in %"
                type="number"
                required
              />
            </div>
            <span className="mt-1.5">
              <RemoveButton
                label={`Remove discount ${index + 1}`}
                onClick={() => discounts.remove(index)}
              />
            </span>
          </div>
        ))}
        {discounts.fields.length < MAX_DISCOUNTS && (
          <AddButton
            label="Add a discount"
            onClick={() => discounts.append({ nights: "", percent: "" })}
          />
        )}
      </fieldset>
    </div>
  );
};

export default PricesInput;
