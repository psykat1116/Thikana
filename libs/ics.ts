import { DAY, dayDate } from "@/libs/dates";

interface CalendarEvent {
  id: string;
  title: string;
  place?: string | null;
  pin: number[];
  url: string;
  start: Date;
  end: Date;
  checkIn?: string | null; // "14:00"
  checkOut?: string | null;
}

const escape = (text: string) =>
  text.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");

// Lines may have at most 75 bytes; longer ones go on after a line break and space
const fold = (line: string) => {
  const parts = [""];
  let bytes = 0;
  for (const character of line) {
    const size = Buffer.byteLength(character);
    if (bytes + size > 73) {
      parts.push("");
      bytes = 0;
    }
    parts[parts.length - 1] += character;
    bytes += size;
  }
  return parts.join("\r\n ");
};

const compact = (date: Date) => date.toISOString().slice(0, 10).replace(/-/g, "");

export const formatICS = (event: CalendarEvent) => {
  const start = dayDate(event.start);
  const end = dayDate(event.end);
  // A time without a zone means "local time there", which is what a guest needs
  const at = (name: string, date: Date, time: string) =>
    `${name}:${compact(date)}T${time.replace(":", "")}00`;
  const times =
    event.checkIn && event.checkOut
      ? [at("DTSTART", start, event.checkIn), at("DTEND", end, event.checkOut)]
      : [
          `DTSTART;VALUE=DATE:${compact(start)}`,
          // The end of a whole-day event is the day after its last day
          `DTEND;VALUE=DATE:${compact(new Date(end.getTime() + DAY))}`,
        ];
  return (
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Thikana//Trips//EN",
      "BEGIN:VEVENT",
      `UID:${event.id}@thikana`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`,
      ...times,
      `SUMMARY:${escape(event.title)}`,
      ...(event.place ? [`LOCATION:${escape(event.place)}`] : []),
      ...(event.pin.length === 2 ? [`GEO:${event.pin.join(";")}`] : []),
      `URL:${event.url}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ]
      .map(fold)
      .join("\r\n") + "\r\n"
  );
};
