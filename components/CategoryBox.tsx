"use client";
import qs from "query-string";
import Link, { useLinkStatus } from "next/link";
import { IconType } from "react-icons";
import { useSearchParams } from "next/navigation";

interface CategoryBoxProps {
  label: string;
  icon: IconType;
}

// Grows as soon as the link is clicked, before the new results have arrived
const Underline = ({ selected }: { selected: boolean }) => {
  const { pending } = useLinkStatus();
  const isActive = pending ? !selected : selected;
  return (
    <span
      aria-hidden
      className={`absolute inset-x-0 bottom-0 h-0.5 bg-ink transition duration-300 ease-smooth ${
        isActive
          ? "scale-x-100"
          : "scale-x-0 opacity-30 group-hover/category:scale-x-100"
      }`}
    />
  );
};

const CategoryBox: React.FC<CategoryBoxProps> = ({ label, icon: Icon }) => {
  const params = useSearchParams();
  const selected = params?.get("category") === label;

  // Choosing the active category again removes the filter
  const href = qs.stringifyUrl({
    url: "/",
    query: {
      ...qs.parse(params?.toString() ?? ""),
      category: selected ? undefined : label,
    },
  });

  return (
    <Link
      href={href}
      scroll={false}
      aria-current={selected ? "true" : undefined}
      className={`group/category relative flex shrink-0 flex-col items-center gap-2 px-1 pb-3 pt-4 text-xs font-medium transition ${
        selected
          ? "text-ink"
          : "text-muted hover:text-ink"
      }`}
    >
      <Icon
        size={24}
        aria-hidden
        className="transition duration-300 ease-smooth group-hover/category:-translate-y-0.5"
      />
      {label}
      <Underline selected={selected} />
    </Link>
  );
};

export default CategoryBox;
