import prisma from "@/libs/prismadb";
import { CoHostInvite, CoHostProfile } from "@/types/User";

const person = { select: { id: true, name: true, image: true } };

// The people shown next to a host. Open invitations are not public.
const getCoHosts = async (hostId: string): Promise<CoHostProfile[]> => {
  const rows = await prisma.coHost.findMany({
    where: { hostId, accepted: true },
    select: { user: person },
    orderBy: { createdAt: "asc" },
  });
  return rows.map(({ user }) => user);
};

// Everything the profile page needs: who I invited, and who I help or could help
export const getMyCoHosting = async (userId: string) => {
  const [invited, received] = await Promise.all([
    prisma.coHost.findMany({
      where: { hostId: userId },
      include: { user: { select: { name: true, image: true, email: true } } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.coHost.findMany({
      where: { userId },
      include: { host: person },
      orderBy: { createdAt: "asc" },
    }),
  ]);
  return {
    invited: invited.map(({ id, accepted, user }) => ({
      id,
      accepted,
      // The host typed this email, but may not know whose name belongs to it
      label: (accepted && user.name) || user.email || "Guest",
      image: accepted ? user.image : null,
    })) as CoHostInvite[],
    received: received.map(({ id, accepted, host }) => ({
      id,
      accepted,
      label: host.name ?? "A host",
      image: host.image,
    })) as CoHostInvite[],
  };
};

export default getCoHosts;
