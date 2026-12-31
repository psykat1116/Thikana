import { FaStar } from "react-icons/fa";

import { plural } from "@/libs/format";
import { formatRating } from "@/libs/reviews";
import { RatingSummary } from "@/types/Listing";

interface RatingProps {
  rating?: RatingSummary;
  withCount?: boolean;
}

const Rating: React.FC<RatingProps> = ({ rating, withCount }) => {
  if (!rating) return null;
  const average = formatRating(rating.average);
  const count = plural(rating.count, "review");
  return (
    <span className="inline-flex shrink-0 items-center gap-1">
      <FaStar size={12} aria-hidden />
      <span aria-hidden>
        {average}
        {withCount && ` · ${count}`}
      </span>
      <span className="sr-only">
        Rated {average} out of 5, {count}
      </span>
    </span>
  );
};

export default Rating;
