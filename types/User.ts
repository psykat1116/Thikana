import { User as DbUser } from "@prisma/client";

import { publicProfile } from "@/libs/profile";

// The user as the app sees it: libs/prismadb.ts never loads the password hash
export type User = Omit<DbUser, "hashedPassword">;

export type CoHostProfile = Pick<DbUser, "id" | "name" | "image">;

// Someone the host invited. Their name stays hidden until they accept.
export interface CoHostInvite {
  id: string;
  accepted: boolean;
  label: string;
  image: string | null;
}

// What visitors may see about a host
export type Host = Pick<DbUser, keyof typeof publicProfile>;
