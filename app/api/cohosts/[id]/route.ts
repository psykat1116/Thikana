import { NextResponse } from "next/server";

import prisma from "@/libs/prismadb";
import getCurrentUser from "@/actions/getCurrentUser";

interface Context {
  params: Promise<{ id: string }>;
}

const answer = (count: number) =>
  count
    ? NextResponse.json({ ok: true })
    : NextResponse.json({ error: "Invitation not found" }, { status: 404 });

const loginFirst = () =>
  NextResponse.json({ error: "Please log in first" }, { status: 401 });

// Accepts an invitation. Only the invited person can do that.
export async function PATCH(request: Request, { params }: Context) {
  const user = await getCurrentUser();
  if (!user) return loginFirst();
  const { id } = await params;
  const { count } = await prisma.coHost.updateMany({
    where: { id, userId: user.id },
    data: { accepted: true },
  });
  return answer(count);
}

// The host removes a co-host, or the co-host declines or leaves
export async function DELETE(request: Request, { params }: Context) {
  const user = await getCurrentUser();
  if (!user) return loginFirst();
  const { id } = await params;
  const { count } = await prisma.coHost.deleteMany({
    where: { id, OR: [{ hostId: user.id }, { userId: user.id }] },
  });
  return answer(count);
}
