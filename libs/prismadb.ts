import { PrismaClient } from "@prisma/client";

// Password hashes are left out of every query by default, so they can't end up
// in a page or an API response. Login opts back in explicitly. The same goes for
// the exact spot of a listing, which only the host and booked guests may see,
// and its version, which would show how often a place is booked.
const createClient = () =>
  new PrismaClient({ omit: { user: { hashedPassword: true }, listing: { pin: true, version: true } } });

declare global {
  var prisma: ReturnType<typeof createClient> | undefined;
}

const client = globalThis.prisma || createClient();
if (process.env.NODE_ENV !== "production") globalThis.prisma = client;

export default client;
