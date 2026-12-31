import prisma from "@/libs/prismadb";

const person = { select: { name: true, image: true } };

// One stay, only for the guest who booked it
const getTrip = async (reservationId: string, userId: string) => {
  if (!/^[a-f\d]{24}$/i.test(reservationId)) return null;
  return prisma.reservation.findFirst({
    where: { id: reservationId, userId },
    include: {
      listing: { include: { user: person } },
      payment: { select: { paymentId: true, orderId: true, createdAt: true } },
      review: true,
    },
  });
};

export type Trip = NonNullable<Awaited<ReturnType<typeof getTrip>>>;

export default getTrip;
