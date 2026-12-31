export const MAX_COMMENT = 1000;

// Optional ratings besides the main one
export const ASPECTS = [
  { key: "cleanliness", label: "Cleanliness" },
  { key: "location", label: "Location" },
  { key: "value", label: "Value for money" },
] as const;

// Guests can review a stay once it is over
export const canReview = (checkout: Date | string) =>
  new Date(checkout).getTime() <= Date.now();

// Hosts who get a badge: enough reviews to mean something, and good ones
export const isTopRated = (rating?: { average: number; count: number }) =>
  !!rating && rating.count >= 10 && rating.average >= 4.5;

export const formatRating = (average: number) =>
  average.toLocaleString("en-IN", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 2,
  });
