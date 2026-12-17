import { NextRequest } from "next/server";
import { execute, queryOne } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";

const VALID_STATUSES = [
  "Pending",
  "Accepted",
  "On the Way",
  "In Progress",
  "Completed",
  "Cancelled",
];

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  await ensureSeeded();
  const { id } = await context.params;
  const bookingId = Number(id);
  const body = await request.json();

  const existing = await queryOne<{
    id: number;
    technician_id: number;
    status: string;
    payment_status: string;
  }>("SELECT id, technician_id, status, payment_status FROM bookings WHERE id = $1", [
    bookingId,
  ]);

  if (!existing) {
    return Response.json({ error: "Booking not found" }, { status: 404 });
  }

  if (body.status && !VALID_STATUSES.includes(body.status)) {
    return Response.json({ error: "Invalid status" }, { status: 400 });
  }

  const nextStatus = body.status || existing.status;
  const nextPaymentStatus =
    nextStatus === "Completed" && existing.payment_status === "Escrow Held"
      ? "Released to Tech"
      : existing.payment_status;

  await execute(
    "UPDATE bookings SET status = $1, payment_status = $2, updated_at = NOW() WHERE id = $3",
    [nextStatus, nextPaymentStatus, bookingId]
  );

  if (existing.status !== "Completed" && nextStatus === "Completed") {
    await execute(
      "UPDATE technicians SET completed_jobs = completed_jobs + 1 WHERE id = $1",
      [existing.technician_id]
    );
  }

  const updated = await queryOne(
    `SELECT b.*, t.name AS technician_name, t.area AS technician_area, t.phone AS technician_phone, t.verified AS technician_verified
     FROM bookings b JOIN technicians t ON t.id = b.technician_id WHERE b.id = $1`,
    [bookingId]
  );

  return Response.json({ booking: updated });
}
