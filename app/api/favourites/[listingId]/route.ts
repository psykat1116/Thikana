import { NextResponse } from "next/server";

import { isId } from "@/libs/input";
import prisma from "@/libs/prismadb";
import { setFavourite } from "@/libs/favourites";
import getCurrentUser from "@/actions/getCurrentUser";

interface Context {
  params: Promise<{ listingId: string }>;
}

const change = async ({ params }: Context, saved: boolean) => {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please log in first" }, { status: 401 });
  }

  const { listingId } = await params;
  if (!isId(listingId)) {
    return NextResponse.json({ error: "Invalid listing id" }, { status: 400 });
  }
  if (saved && !(await prisma.listing.count({ where: { id: listingId } }))) {
    return NextResponse.json(
      { error: "This place isn't available any more" },
      { status: 404 }
    );
  }

  await setFavourite(user.id, listingId, saved);
  return NextResponse.json({ ok: true });
};

export const POST = (request: Request, context: Context) => change(context, true);

export const DELETE = (request: Request, context: Context) =>
  change(context, false);
