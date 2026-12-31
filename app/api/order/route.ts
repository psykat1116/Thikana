import { NextResponse } from "next/server";

import razorpay from "@/libs/razorpay";
import { isOrderKey, orderOnce } from "@/libs/orderRequest";
import getCurrentUser from "@/actions/getCurrentUser";
import { BookingError, feesToNotes, quoteStay } from "@/libs/booking";

export async function POST(request: Request) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const key = request.headers.get("Idempotency-Key");
  if (!isOrderKey(key)) {
    return NextResponse.json(
      { error: "Please reload the page and try again" },
      { status: 400 }
    );
  }

  try {
    const stay = await quoteStay(await request.json().catch(() => null));

    const amount = stay.totalPrice * 100;

    const id = await orderOnce(currentUser.id, key, stay, async () => {
      const order = await razorpay.orders.create({
        amount,
        currency: "INR",
        receipt: `Receipt_${Date.now()}`,
        // Read back after payment, so the booking always matches what was paid for
        notes: {
          userId: currentUser.id,
          listingId: stay.listingId,
          startDate: stay.start.toISOString(),
          endDate: stay.end.toISOString(),
          cleaningFee: String(stay.cleaningFee),
          discount: String(stay.discount),
          ...feesToNotes(stay.fees),
        },
      });
      return order.id;
    });

    // The key ID is public: Razorpay's checkout needs it in the browser
    return NextResponse.json({ id, amount, key: process.env.RAZORPAY_KEY });
  } catch (error: any) {
    if (error instanceof BookingError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    console.log("[ORDER_CREATION_ERROR]", error?.error ?? error);
    return NextResponse.json(
      { error: "Could not start the payment. Please try again." },
      { status: 500 }
    );
  }
}
