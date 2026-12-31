export const HOURS = Array.from(
  { length: 24 },
  (_, hour) => `${String(hour).padStart(2, "0")}:00`
);

// "14:00" becomes "2:00 pm"
export const formatHour = (time: string) => {
  const hour = Number(time.slice(0, 2));
  return `${hour % 12 || 12}:00 ${hour < 12 ? "am" : "pm"}`;
};

export const RULES = [
  { key: "petsAllowed", label: "Pets", yes: "Pets allowed", no: "No pets" },
  {
    key: "smokingAllowed",
    label: "Smoking",
    yes: "Smoking allowed",
    no: "No smoking",
  },
  {
    key: "partiesAllowed",
    label: "Parties and events",
    yes: "Parties and events allowed",
    no: "No parties or events",
  },
] as const;
