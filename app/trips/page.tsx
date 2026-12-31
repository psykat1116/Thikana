import Empty from "@/components/Empty";
import getCurrentUser from "@/actions/getCurrentUser";
import getReservation from "@/actions/getReservation";
import TripsClient from "@/components/TripsClient";

const Page = async () => {
  const currentUser = await getCurrentUser();
  if (!currentUser)
    return (
      <Empty title="Log in to see your trips" subtitle="You need an account for this page." action="login" />
    );
  const reservations = await getReservation({
    userId: currentUser.id,
  });
  if (reservations.length === 0) {
    return (
      <Empty title="No trips yet" subtitle="When you book a stay, it will show up here." action="explore" />
    );
  }
  return <TripsClient currentUser={currentUser} reservations={reservations} />;
};

export default Page;
