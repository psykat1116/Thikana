"use client";
import { FiMinus, FiPlus } from "react-icons/fi";

interface CounterProps {
  title: string;
  subtitle: string;
  value: number;
  min?: number;
  emptyLabel?: string; // Shown instead of 0
  onChange: (value: number) => void;
}

const step =
  "flex size-11 items-center justify-center rounded-full border border-neutral-400 text-muted transition hover:border-ink hover:text-ink disabled:cursor-not-allowed disabled:opacity-30";

const Counter: React.FC<CounterProps> = ({
  title,
  subtitle,
  value,
  min = 1,
  emptyLabel = "Any",
  onChange,
}) => {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <div className="font-medium">{title}</div>
        <div className="text-sm text-muted">{subtitle}</div>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className={step}
          disabled={value <= min}
          aria-label={`Fewer ${title.toLowerCase()}`}
          onClick={() => onChange(value - 1)}
        >
          <FiMinus />
        </button>
        <span className="w-9 text-center tabular-nums" aria-live="polite">
          {value || emptyLabel}
        </span>
        <button
          type="button"
          className={step}
          aria-label={`More ${title.toLowerCase()}`}
          onClick={() => onChange(value + 1)}
        >
          <FiPlus />
        </button>
      </div>
    </div>
  );
};

export default Counter;
