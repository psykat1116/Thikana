import bcrypt from "bcrypt";
import { NextResponse } from "next/server";

import prisma from "@/libs/prismadb";
import { InputError, text } from "@/libs/input";
import { MAX_FACT } from "@/constant/profile";

const fail = (error: string, status: number) =>
  NextResponse.json({ error }, { status });

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const email = text(body?.email, "Email", 254);
    const name = text(body?.name, "Name", MAX_FACT);
    const password = body?.password;
    if (!password || typeof password !== "string") {
      return fail("Password is required", 400);
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) return fail("User already exists", 400);

    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { email, name, hashedPassword },
    });
    return NextResponse.json({ user });
  } catch (error: any) {
    if (error instanceof InputError) return fail(error.message, 400);
    // Someone signed up with this email a moment ago
    if (error?.code === "P2002") return fail("User already exists", 400);
    console.log(error);
    return fail("Something went wrong. Please try again.", 500);
  }
}
