import { NextResponse } from "next/server";

import prisma from "@/libs/prismadb";
import getCurrentUser from "@/actions/getCurrentUser";
import { InputError } from "@/libs/input";
import { parseListing } from "@/libs/listingInput";

export async function POST(request: Request) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: "Please log in first" }, { status: 401 });
  }

  try {
    const data = parseListing(await request.json().catch(() => null));
    const listing = await prisma.listing.create({
      data: { ...data, userId: currentUser.id },
    });
    return NextResponse.json(listing, { status: 201 });
  } catch (error) {
    if (error instanceof InputError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }
}
