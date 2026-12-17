import { NextRequest } from "next/server";
import { execute, queryOne } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import type { PaymentMethod, PaymentStatus } from "@/lib/types";

export async function POST(request: NextRequest) {
  await ensureSeeded();
  const body = await request.json();

  const bookingId = Number(body.booking_id);
  const paymentMethod = (body.payment_method || "JazzCash") as PaymentMethod;

  const booking = await queryOne<{
    id: number;
    status: string;
    final_amount: number;
  }>("SELECT id, status, final_amount FROM bookings WHERE id = $1", [bookingId]);

  if (!booking) {
    return Response.json({ error: "Booking not found" }, { status: 404 });
  }

  let nextPaymentStatus: PaymentStatus = "Paid";
  if (paymentMethod !== "Cash") {
    nextPaymentStatus =
      booking.status === "Completed" ? "Released to Tech" : "Escrow Held";
  }

  const paymentRef = `TXN-${Date.now().toString().slice(-6)}`;

  await execute(
    `UPDATE bookings
     SET payment_method = $1, payment_status = $2, payment_ref = $3, updated_at = NOW()
     WHERE id = $4`,
    [paymentMethod, nextPaymentStatus, paymentRef, bookingId]
  );

  const updated = await queryOne(
    `SELECT b.*, t.name AS technician_name, t.area AS technician_area, t.phone AS technician_phone, t.verified AS technician_verified
     FROM bookings b JOIN technicians t ON t.id = b.technician_id WHERE b.id = $1`,
    [bookingId]
  );

  return Response.json({ booking: updated, payment_ref: paymentRef });
}
