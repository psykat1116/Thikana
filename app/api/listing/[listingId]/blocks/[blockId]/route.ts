import { NextResponse } from "next/server";

import prisma from "@/libs/prismadb";
import getCurrentUser from "@/actions/getCurrentUser";

interface Context {
  params: Promise<{ listingId: string; blockId: string }>;
}

const isId = (value: string) => /^[a-f\d]{24}$/i.test(value);

// Opens closed days again
export async function DELETE(request: Request, { params }: Context) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please log in first" }, { status: 401 });
  }
  const { listingId, blockId } = await params;
  const { count } =
    isId(listingId) && isId(blockId)
      ? await prisma.blockedDate.deleteMany({
          where: { id: blockId, listingId, listing: { userId: user.id } },
        })
      : { count: 0 };
  return count
    ? NextResponse.json({ ok: true })
    : NextResponse.json({ error: "Not found" }, { status: 404 });
}
