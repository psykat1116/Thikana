"use client";
import { FieldErrors, FieldValues, get, UseFormRegister } from "react-hook-form";

interface InputProps {
  id: string;
  label: string;
  type?: string;
  disabled?: boolean;
  formatPrice?: boolean;
  required?: boolean;
  multiline?: boolean;
  autoComplete?: string;
  maxLength?: number;
  register: UseFormRegister<FieldValues>;
  errors: FieldErrors;
}

const Input: React.FC<InputProps> = ({
  id,
  label,
  type,
  disabled,
  formatPrice,
  autoComplete,
  maxLength,
  register,
  required,
  multiline,
  errors,
}) => {
  const hasError = !!get(errors, id);
  const Field = multiline ? "textarea" : "input";
  return (
    <div className="w-full">
      <div className="relative">
        {formatPrice && (
          <span className="absolute bottom-2 left-4" aria-hidden>
            ₹
          </span>
        )}
        <Field
          id={id}
          disabled={disabled}
          {...register(id, { required })}
          placeholder=" "
          type={multiline ? undefined : type}
          autoComplete={autoComplete}
          maxLength={maxLength}
          aria-invalid={hasError}
          aria-describedby={hasError ? `${id}-error` : undefined}
          className={`peer w-full rounded-xl bg-white pb-2 pr-4 border outline-hidden transition focus:ring-1 disabled:cursor-not-allowed disabled:opacity-60 ${
            formatPrice ? "pl-8" : "pl-4"
          } ${multiline ? "block h-40 resize-y pt-8" : "h-14 pt-6"} ${
            hasError
              ? "border-red-700 focus:ring-red-700"
              : "border-neutral-400 focus:border-ink focus:ring-ink"
          }`}
        />
        <label
          htmlFor={id}
          className={`pointer-events-none absolute text-xs transition-all ${
            multiline
              ? "left-px right-5 top-px rounded-tl-xl bg-white pb-1 pl-[15px] pt-2"
              : "left-4 top-2"
          } ${
            formatPrice || multiline
              ? ""
              : "peer-placeholder-shown:top-4 peer-placeholder-shown:text-base peer-focus:top-2 peer-focus:text-xs"
          } ${hasError ? "text-red-700" : "text-muted"}`}
        >
          {label}
        </label>
      </div>
      {hasError && (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-red-700">
          {label} is required
        </p>
      )}
    </div>
  );
};

export default Input;
