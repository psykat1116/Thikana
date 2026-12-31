import { site } from "@/constant/site";
import getPin from "@/actions/getPin";
import { formatICS } from "@/libs/ics";
import getTrip from "@/actions/getTrip";
import getCurrentUser from "@/actions/getCurrentUser";

// The stay as a file that every calendar app can open
export async function GET(
  request: Request,
  { params }: { params: Promise<{ reservationId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return new Response("Please log in first", { status: 401 });

  const { reservationId } = await params;
  const trip = await getTrip(reservationId, user.id);
  if (!trip) return new Response("Trip not found", { status: 404 });

  const { pin } = await getPin(trip.listingId, user.id);
  return new Response(
    formatICS({
      id: trip.id,
      title: `Stay at ${trip.listing.title}`,
      place: trip.listing.city,
      pin,
      url: `${site.url}/trips/${trip.id}`,
      start: trip.startDate,
      end: trip.endDate,
      checkIn: trip.listing.checkInTime,
      checkOut: trip.listing.checkOutTime,
    }),
    {
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": 'attachment; filename="trip.ics"',
        "Cache-Control": "private, no-store",
      },
    }
  );
}
