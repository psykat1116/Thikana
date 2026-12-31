"use client";
import { IconType } from "react-icons";

interface ChipSelectProps {
  title: string;
  items: { label: string; icon?: IconType }[];
  value: string[];
  onChange: (value: string[]) => void;
}

// A group of buttons of which any number can be chosen
const ChipSelect: React.FC<ChipSelectProps> = ({
  title,
  items,
  value,
  onChange,
}) => (
  <fieldset>
    <legend className="mb-3 font-medium">{title}</legend>
    <div className="flex flex-wrap gap-2">
      {items.map(({ label, icon: Icon }) => {
        const selected = value.includes(label);
        return (
          <button
            key={label}
            type="button"
            aria-pressed={selected}
            onClick={() =>
              onChange(
                selected
                  ? value.filter((item) => item !== label)
                  : [...value, label]
              )
            }
            className={`flex min-h-11 items-center gap-2 rounded-full px-4 text-sm transition hover:ring-2 hover:ring-ink ${
              selected
                ? "bg-surface font-medium ring-2 ring-ink"
                : "ring-1 ring-line"
            }`}
          >
            {Icon && <Icon size={20} aria-hidden />}
            {label}
          </button>
        );
      })}
    </div>
  </fieldset>
);

export default ChipSelect;
