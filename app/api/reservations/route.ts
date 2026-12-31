import { NextResponse } from "next/server";

import { isSignedBy } from "@/libs/razorpay";
import getCurrentUser from "@/actions/getCurrentUser";
import { confirmBooking } from "@/libs/confirmBooking";

export async function POST(request: Request) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const {
    razorpay_order_id: orderId,
    razorpay_payment_id: paymentId,
    razorpay_signature: signature,
  } = (await request.json().catch(() => null)) ?? {};

  if (!orderId || !paymentId || !signature) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }
  if (
    !isSignedBy(
      process.env.RAZORPAY_SECRET!,
      `${orderId}|${paymentId}`,
      signature
    )
  ) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    const status = await confirmBooking({
      orderId,
      paymentId,
      expectedUserId: currentUser.id,
    });
    if (status === "invalid") {
      return NextResponse.json({ error: "Invalid order" }, { status: 400 });
    }
    if (status === "rejected") {
      return NextResponse.json(
        { error: "These dates were just booked. Your payment is being refunded." },
        { status: 409 }
      );
    }
    return NextResponse.json({ status });
  } catch (error: any) {
    console.log("[RESERVATION_ERROR]", paymentId, error?.error ?? error);
    return NextResponse.json(
      {
        error: `We couldn't confirm your booking yet. Check your trips in a few minutes, or quote payment ${paymentId} for help.`,
      },
      { status: 500 }
    );
  }
}
