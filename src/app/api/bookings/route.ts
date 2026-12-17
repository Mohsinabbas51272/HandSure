import { NextRequest } from "next/server";
import { queryAll, queryOne } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { calculatePriceEstimate } from "@/lib/pricing";
import { getSessionUser } from "@/lib/auth";
import type { ServiceCategory, Technician, UrgencyLevel } from "@/lib/types";

export async function GET(request: NextRequest) {
  await ensureSeeded();
  const { searchParams } = new URL(request.url);
  const technicianId = searchParams.get("technicianId");
  const status = searchParams.get("status");
  const scope = searchParams.get("scope");

  let sql = `
    SELECT b.*,
      t.name AS technician_name,
      t.area AS technician_area,
      t.phone AS technician_phone,
      t.verified AS technician_verified
    FROM bookings b
    JOIN technicians t ON t.id = b.technician_id
    WHERE 1=1
  `;
  const params: (string | number)[] = [];
  let idx = 1;

  if (scope === "me") {
    const user = await getSessionUser();
    if (!user) {
      return Response.json({ bookings: [] });
    }
    if (user.role === "customer") {
      sql += ` AND b.user_id = $${idx++}`;
      params.push(user.id);
    } else if (user.role === "technician" && user.technician_id) {
      sql += ` AND b.technician_id = $${idx++}`;
      params.push(user.technician_id);
    }
  } else if (scope === "registered") {
    sql += " AND b.user_id IS NOT NULL";
  }

  if (technicianId && technicianId !== "All") {
    sql += ` AND b.technician_id = $${idx++}`;
    params.push(Number(technicianId));
  }
  if (status && status !== "All") {
    sql += ` AND b.status = $${idx++}`;
    params.push(status);
  }

  sql += " ORDER BY b.id DESC";
  const rows = await queryAll(sql, params);
  return Response.json({ bookings: rows });
}

export async function POST(request: NextRequest) {
  await ensureSeeded();
  const body = await request.json();

  const technician = await queryOne<Technician>(
    "SELECT * FROM technicians WHERE id = $1",
    [Number(body.technician_id)]
  );

  if (!technician) {
    return Response.json({ error: "Selected technician not found" }, { status: 404 });
  }

  const urgency = (body.urgency || "Standard") as UrgencyLevel;
  const category = (body.category || technician.category) as ServiceCategory;
  const serviceType = body.service_type || "General Inspection & Repair";

  const estimate = calculatePriceEstimate({
    category,
    serviceType,
    urgency,
    baseVisitFee: technician.base_visit_fee,
    commissionRate: technician.commission_rate,
  });

  const sessionUser = await getSessionUser();
  const maxRow = await queryOne<{ maxid: number }>(
    "SELECT COALESCE(MAX(id), 0) as maxid FROM bookings"
  );
  let seq = 1041 + Number(maxRow?.maxid ?? 0);
  let bookingCode = `KS-${seq}`;
  while (await queryOne("SELECT 1 FROM bookings WHERE booking_code = $1", [bookingCode])) {
    seq += 1;
    bookingCode = `KS-${seq}`;
  }

  const inserted = await queryOne<{ id: number }>(
    `INSERT INTO bookings (
      booking_code, customer_name, customer_phone, city, address,
      technician_id, category, service_type, urgency, scheduled_date, scheduled_slot,
      estimated_min, estimated_max, final_amount, commission_amount, technician_payout,
      status, user_id, payment_method, payment_status, notes
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,'Pending',$17,$18,'Unpaid',$19)
    RETURNING id`,
    [
      bookingCode,
      body.customer_name || sessionUser?.name || "Customer",
      body.customer_phone || sessionUser?.phone || "",
      body.city || technician.city,
      body.address,
      technician.id,
      category,
      serviceType,
      urgency,
      body.scheduled_date,
      body.scheduled_slot,
      estimate.estimatedMin,
      estimate.estimatedMax,
      estimate.suggestedFinal,
      estimate.commissionAmount,
      estimate.technicianPayout,
      sessionUser?.id ?? null,
      body.payment_method || "Cash",
      body.notes || "",
    ]
  );

  const created = await queryOne(
    `SELECT b.*, t.name AS technician_name, t.area AS technician_area, t.phone AS technician_phone, t.verified AS technician_verified
     FROM bookings b JOIN technicians t ON t.id = b.technician_id WHERE b.id = $1`,
    [inserted?.id]
  );

  return Response.json({ booking: created, estimate }, { status: 201 });
}
