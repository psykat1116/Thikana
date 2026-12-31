import { NextResponse } from "next/server";

import prisma from "@/libs/prismadb";
import { InputError, text } from "@/libs/input";
import getCurrentUser from "@/actions/getCurrentUser";
import { MAX_LIST_NAME, MAX_LISTS } from "@/constant/wishlists";

const fail = (error: string, status: number) =>
  NextResponse.json({ error }, { status });

// Creates an empty list
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("Please log in first", 401);
  try {
    const body = await request.json().catch(() => null);
    const name = text(body?.name, "Name", MAX_LIST_NAME);
    if ((await prisma.wishlist.count({ where: { userId: user.id } })) >= MAX_LISTS) {
      return fail(`You can have up to ${MAX_LISTS} lists`, 409);
    }
    const { id } = await prisma.wishlist.create({
      data: { name, userId: user.id },
    });
    return NextResponse.json({ id }, { status: 201 });
  } catch (error) {
    if (error instanceof InputError) return fail(error.message, 400);
    throw error;
  }
}
