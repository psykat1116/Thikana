import { NextResponse } from "next/server";

import prisma from "@/libs/prismadb";
import { MAX_CO_HOSTS } from "@/constant/profile";
import getCurrentUser from "@/actions/getCurrentUser";

const fail = (error: string, status: number) =>
  NextResponse.json({ error }, { status });

// Invites someone with an account to be a co-host
export async function POST(request: Request) {
  const host = await getCurrentUser();
  if (!host) return fail("Please log in first", 401);

  const body = await request.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  if (!email) return fail("Please enter an email address", 400);
  if (email === host.email) return fail("You are already the host", 400);

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (!user) return fail("Nobody has an account with this email", 404);

  if ((await prisma.coHost.count({ where: { hostId: host.id } })) >= MAX_CO_HOSTS) {
    return fail(`You can have up to ${MAX_CO_HOSTS} co-hosts`, 409);
  }

  try {
    await prisma.coHost.create({
      data: { id: `${host.id}_${user.id}`, hostId: host.id, userId: user.id },
    });
  } catch (error: any) {
    if (error.code === "P2002") {
      return fail("You already invited this person", 409);
    }
    throw error;
  }
  return NextResponse.json({ ok: true });
}
