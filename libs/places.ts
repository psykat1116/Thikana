export const placeName = (city?: string | null, country?: string) =>
  [city, country].filter(Boolean).join(", ");
