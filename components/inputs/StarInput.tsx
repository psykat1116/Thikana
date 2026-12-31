"use client";
import { FaStar } from "react-icons/fa";

interface StarInputProps {
  value: number;
  name?: string;
  label?: string;
  small?: boolean;
  onChange: (value: number) => void;
}

const StarInput: React.FC<StarInputProps> = ({
  value,
  onChange,
  name = "rating",
  label = "Your rating",
  small,
}) => (
  <fieldset className={small ? "relative" : ""}>
    <legend
      className={small ? "absolute left-0 top-2.5 text-sm" : "mb-1 font-medium"}
    >
      {label}
    </legend>
    <div className={small ? "flex justify-end" : "-ml-1.5 flex"}>
      {[1, 2, 3, 4, 5].map((star) => (
        <label
          key={star}
          className="flex size-11 cursor-pointer items-center justify-center rounded-lg has-focus-visible:outline-2 has-focus-visible:outline-ink"
        >
          <input
            type="radio"
            name={name}
            value={star}
            checked={value === star}
            onChange={() => onChange(star)}
            aria-label={star === 1 ? "1 star" : `${star} stars`}
            className="sr-only"
          />
          <FaStar
            size={small ? 20 : 30}
            aria-hidden
            className={`transition ${
              star <= value ? "text-ink" : "text-neutral-300"
            }`}
          />
        </label>
      ))}
    </div>
  </fieldset>
);

export default StarInput;
