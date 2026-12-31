export const DAY = 24 * 60 * 60 * 1000;

// Stays are saved as midnight in the guest's time zone, which is a different
// moment for everyone: from 13 hours before midnight UTC in New Zealand's summer to
// 10 hours after it in Hawaii. Adding 13 hours gives the calendar day the guest
// chose, and the browser and the server get the same answer.
const EARLIEST = 13 * 60 * 60 * 1000;

export const dayNumber = (date: Date | string) =>
  Math.floor((new Date(date).getTime() + EARLIEST) / DAY);

// The first moment that counts as that day anywhere, to compare days in a query
export const firstMoment = (day: number) => new Date(day * DAY - EARLIEST);

// That day as a date at midnight UTC. Only read it with getUTC... functions.
export const dayDate = (date: Date | string) => new Date(dayNumber(date) * DAY);

// That day as midnight on this computer, for calendars and for showing it
export const localDay = (date: Date | string) => {
  const day = dayDate(date);
  return new Date(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate());
};

export const nightsBetween = (start: Date | string, end: Date | string) =>
  dayNumber(end) - dayNumber(start);

interface Period {
  startDate: Date;
  endDate: Date;
}

// Every night that is taken. The last day is free for the next guest.
export const takenNights = (periods: Period[]) =>
  periods.flatMap(({ startDate, endDate }) =>
    Array.from(
      { length: Math.max(0, nightsBetween(startDate, endDate)) },
      (_, night) => localDay(new Date((dayNumber(startDate) + night) * DAY))
    )
  );
