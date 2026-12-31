import { NextResponse } from "next/server";
import { isSignedBy } from "@/libs/razorpay";
import { confirmBooking } from "@/libs/confirmBooking";

// Razorpay calls this when an order is paid, even if the guest closed the tab.
// Any reply other than 2xx makes Razorpay try again later.
export async function POST(request: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) {
    console.log("[WEBHOOK_ERROR] RAZORPAY_WEBHOOK_SECRET is not set");
    return NextResponse.json({ error: "Not configured" }, { status: 500 });
  }

  const body = await request.text();
  if (!isSignedBy(secret, body, request.headers.get("x-razorpay-signature"))) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const event = JSON.parse(body);
  if (event.event !== "order.paid") {
    return NextResponse.json({ status: "ignored" });
  }

  const orderId = event.payload.order.entity.id;
  const paymentId = event.payload.payment.entity.id;
  try {
    const status = await confirmBooking({ orderId, paymentId });
    return NextResponse.json({ status });
  } catch (error: any) {
    console.log("[WEBHOOK_ERROR]", paymentId, error?.error ?? error);
    return NextResponse.json({ error: "Please retry" }, { status: 500 });
  }
}
