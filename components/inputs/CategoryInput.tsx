"use client";
import { IconType } from "react-icons";

interface CategoryInputProps {
  label: string;
  icon: IconType;
  selected: boolean;
  onClick: (value: string) => void;
}

const CategoryInput: React.FC<CategoryInputProps> = ({
  label,
  icon: Icon,
  selected,
  onClick,
}) => {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onClick(label)}
      className={`flex w-full flex-col gap-3 rounded-2xl p-4 text-left font-medium transition hover:ring-2 hover:ring-ink ${
        selected ? "bg-surface ring-2 ring-ink" : "ring-1 ring-line"
      }`}
    >
      <Icon size={28} aria-hidden />
      {label}
    </button>
  );
};

export default CategoryInput;
