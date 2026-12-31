import Empty from "@/components/Empty";
import getCurrentUser from "@/actions/getCurrentUser";
import getReservation from "@/actions/getReservation";
import ReservationClient from "@/components/ReservationClient";

const Page = async () => {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return (
      <Empty title="Log in to see your reservations" subtitle="You need an account for this page." action="login" />
    );
  }
  const reservation = await getReservation({ authorId: currentUser.id });
  if (!reservation.length) {
    return (
      <Empty title="No reservations yet" subtitle="Bookings on your places will show up here." action="explore" />
    );
  }
  return (
    <ReservationClient currentUser={currentUser} reservation={reservation} />
  );
};

export default Page;
