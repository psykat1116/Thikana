import { NextResponse } from "next/server";

import prisma from "@/libs/prismadb";
import { MAX_COMMENT } from "@/libs/reviews";
import getCurrentUser from "@/actions/getCurrentUser";

const fail = (error: string, status: number) =>
  NextResponse.json({ error }, { status });

// The host's public answer to a review. An empty one removes it.
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ reviewId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return fail("Please log in first", 401);

  const body = await request.json().catch(() => null);
  if (typeof body?.reply !== "string") return fail("Please write a reply", 400);
  const reply = body.reply.trim();
  if (reply.length > MAX_COMMENT) {
    return fail(`Replies can have at most ${MAX_COMMENT} characters`, 400);
  }

  const { reviewId } = await params;
  const { count } = /^[a-f\d]{24}$/i.test(reviewId)
    ? await prisma.review.updateMany({
        where: { id: reviewId, listing: { userId: user.id } },
        data: { reply: reply || null, repliedAt: reply ? new Date() : null },
      })
    : { count: 0 };
  return count
    ? NextResponse.json({ ok: true })
    : fail("Review not found", 404);
}
