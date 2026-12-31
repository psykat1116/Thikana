"use client";
import { FieldValues, UseFormRegister } from "react-hook-form";

import { formatHour, HOURS, RULES } from "@/constant/houseRules";

interface HouseRulesInputProps {
  register: UseFormRegister<FieldValues>;
  disabled?: boolean;
}

const hours = HOURS.map((hour) => [hour, formatHour(hour)]);

const FIELDS = [
  { id: "checkInTime", label: "Check-in from", options: hours },
  { id: "checkOutTime", label: "Checkout by", options: hours },
  ...RULES.map(({ key, label }) => ({
    id: key,
    label,
    options: [
      ["true", "Allowed"],
      ["false", "Not allowed"],
    ],
  })),
];

const HouseRulesInput: React.FC<HouseRulesInputProps> = ({
  register,
  disabled,
}) => (
  <div className="grid gap-4 sm:grid-cols-2">
    {FIELDS.map(({ id, label, options }) => (
      <label key={id} className="text-sm text-muted">
        {label}
        <select
          {...register(id)}
          disabled={disabled}
          className="mt-1 block h-12 w-full rounded-xl border border-neutral-400 bg-white px-3 text-base text-ink outline-hidden transition focus:border-ink focus:ring-1 focus:ring-ink"
        >
          <option value="">Not specified</option>
          {options.map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </select>
      </label>
    ))}
  </div>
);

export default HouseRulesInput;
