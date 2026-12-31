const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export const formatPrice = (amount: number) => rupees.format(amount);

export const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

// Reads only the calendar date of an ISO string, so the server and the browser
// agree on the day even when they are in different time zones
export const parseDay = (iso?: string | null) => {
  // Browsers disagree on what a malformed date means, so check the shape first
  const day = iso?.match(/^\d{4}-\d{2}-\d{2}/)?.[0];
  const date = new Date(`${day}T00:00:00`);
  return day && !Number.isNaN(date.getTime()) ? date : undefined;
};
