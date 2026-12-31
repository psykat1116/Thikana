import { NextResponse } from "next/server";

import { isId } from "@/libs/input";
import prisma from "@/libs/prismadb";
import razorpay from "@/libs/razorpay";
import getCurrentUser from "@/actions/getCurrentUser";

interface IParams {
  reservationId?: string;
}

export async function GET(req: Request, { params }: { params: Promise<IParams> }) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { reservationId } = await params;
    if (!isId(reservationId)) {
      return new NextResponse("No Payment Details Found", { status: 404 });
    }

    const payment = await prisma.payment.findUnique({
      where: {
        userId: user.id,
        reservationId,
      },
    });

    if (!payment) {
      return new NextResponse("No Payment Details Found", { status: 404 });
    }

    const order = await razorpay.payments.fetch(payment.paymentId);
    if (!order) {
      return new NextResponse("No Payment Details Found", { status: 404 });
    }

    return NextResponse.json(order, { status: 200 });
  } catch (error) {
    console.log("[PAYMENT_FETCH_ERROR]", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
