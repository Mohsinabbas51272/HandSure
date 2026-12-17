import { NextRequest } from "next/server";
import { execute, queryAll, queryOne } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";

export async function GET(request: NextRequest) {
  await ensureSeeded();
  const { searchParams } = new URL(request.url);
  const technicianId = searchParams.get("technicianId");

  let sql = "SELECT * FROM reviews";
  const params: number[] = [];
  if (technicianId) {
    sql += " WHERE technician_id = $1";
    params.push(Number(technicianId));
  }
  sql += " ORDER BY id DESC";

  const rows = await queryAll(sql, params);
  return Response.json({ reviews: rows });
}

export async function POST(request: NextRequest) {
  await ensureSeeded();
  const body = await request.json();

  const rating = Math.min(5, Math.max(1, Number(body.rating || 5)));
  const technicianId = Number(body.technician_id);

  const tech = await queryOne<{
    id: number;
    rating_avg: number;
    review_count: number;
  }>("SELECT id, rating_avg, review_count FROM technicians WHERE id = $1", [
    technicianId,
  ]);

  if (!tech) {
    return Response.json({ error: "Technician not found" }, { status: 404 });
  }

  const created = await queryOne(
    `INSERT INTO reviews (booking_id, technician_id, customer_name, rating, comment)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [
      body.booking_id ? Number(body.booking_id) : null,
      technicianId,
      body.customer_name || "Verified Customer",
      rating,
      body.comment || "Great service!",
    ]
  );

  const newCount = Number(tech.review_count) + 1;
  const newAvg = Number(
    ((Number(tech.rating_avg) * Number(tech.review_count) + rating) / newCount).toFixed(2)
  );

  await execute(
    "UPDATE technicians SET rating_avg = $1, review_count = $2 WHERE id = $3",
    [newAvg, newCount, technicianId]
  );

  return Response.json(
    { review: created, rating_avg: newAvg, review_count: newCount },
    { status: 201 }
  );
}
