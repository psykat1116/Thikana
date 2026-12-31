import { NextResponse } from "next/server";

import prisma from "@/libs/prismadb";
import { InputError } from "@/libs/input";
import { publicProfile } from "@/libs/profile";
import { parseProfile } from "@/libs/profileInput";
import getCurrentUser from "@/actions/getCurrentUser";

// Changes the profile of whoever is logged in, never someone else's
export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please log in first" }, { status: 401 });
  }
  try {
    const data = parseProfile(
      await request.json().catch(() => null),
      user.image
    );
    const profile = await prisma.user.update({
      where: { id: user.id },
      data,
      select: publicProfile,
    });
    return NextResponse.json(profile);
  } catch (error) {
    if (error instanceof InputError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    throw error;
  }
}
