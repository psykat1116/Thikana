import prisma from "@/libs/prismadb";

// Which ways a user can log in, without loading any tokens or the password hash
const getLoginMethods = async (userId: string) => {
  const [accounts, withPassword] = await Promise.all([
    prisma.account.findMany({
      where: { userId },
      select: { provider: true },
    }),
    prisma.user.count({
      where: { id: userId, hashedPassword: { not: null } },
    }),
  ]);
  return {
    providers: accounts.map((account) => account.provider),
    hasPassword: withPassword > 0,
  };
};

export default getLoginMethods;
