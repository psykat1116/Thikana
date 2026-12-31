"use client";
import { IconType } from "react-icons";

interface ListingCategoryProps {
  icon: IconType;
  label: string;
  description: string;
}

const ListingCategory: React.FC<ListingCategoryProps> = ({
  icon: Icon,
  label,
  description,
}) => {
  return (
    <div className="flex items-start gap-5">
      <Icon size={28} className="shrink-0" aria-hidden />
      <div>
        <h3 className="font-semibold">{label}</h3>
        <p className="mt-1 text-sm leading-6 text-muted">{description}</p>
      </div>
    </div>
  );
};

export default ListingCategory;
