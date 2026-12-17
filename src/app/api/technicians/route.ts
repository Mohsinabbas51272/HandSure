import { NextRequest } from "next/server";
import { queryAll, queryOne } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";

export async function GET(request: NextRequest) {
  await ensureSeeded();
  const { searchParams } = new URL(request.url);
  const city = searchParams.get("city");
  const category = searchParams.get("category");
  const verifiedOnly = searchParams.get("verifiedOnly") === "true";
  const registeredOnly = searchParams.get("registeredOnly") === "true";
  const search = searchParams.get("search")?.trim().toLowerCase();

  let sql = "SELECT * FROM technicians WHERE 1=1";
  const params: (string | number)[] = [];
  let idx = 1;

  if (registeredOnly) {
    sql += " AND is_demo = 0 AND id > 8";
  }
  if (city && city !== "All") {
    sql += ` AND city = $${idx++}`;
    params.push(city);
  }
  if (category && category !== "All") {
    sql += ` AND category = $${idx++}`;
    params.push(category);
  }
  if (verifiedOnly) {
    sql += " AND verified = 1";
  }
  if (search) {
    sql += ` AND (LOWER(name) LIKE $${idx} OR LOWER(area) LIKE $${idx} OR LOWER(category) LIKE $${idx} OR LOWER(bio) LIKE $${idx})`;
    idx += 1;
    params.push(`%${search}%`);
  }

  sql += " ORDER BY verified DESC, distance_km ASC, rating_avg DESC";

  const rows = await queryAll(sql, params);
  return Response.json({ technicians: rows });
}

export async function POST(request: NextRequest) {
  await ensureSeeded();
  const body = await request.json();

  const tier = body.subscription_tier || "Free";
  const tierConfig: Record<string, { fee: number; rate: number }> = {
    Free: { fee: 0, rate: 0.15 },
    Pro: { fee: 2500, rate: 0.10 },
    Elite: { fee: 5000, rate: 0.07 },
  };
  const cfg = tierConfig[tier] ?? tierConfig.Free;

  const created = await queryOne(
    `INSERT INTO technicians (
      name, phone, category, city, area, distance_km,
      verified, cnic_verified, background_checked, experience_years,
      bio, avatar_color, rating_avg, review_count, completed_jobs,
      base_visit_fee, hourly_rate, currency, services_json,
      subscription_tier, subscription_fee, commission_rate, available, is_demo
    ) VALUES ($1,$2,$3,$4,$5,$6,0,1,0,$7,$8,'#0f766e',5.0,0,0,$9,$10,'PKR','[]',$11,$12,$13,1,0)
    RETURNING *`,
    [
      body.name,
      body.phone,
      body.category,
      body.city || "Lahore",
      body.area || "Gulberg",
      Number(body.distance_km ?? 2.5),
      Number(body.experience_years ?? 2),
      body.bio || "Experienced local technician ready for same-day service.",
      Number(body.base_visit_fee ?? 500),
      Number(body.hourly_rate ?? 800),
      tier,
      cfg.fee,
      cfg.rate,
    ]
  );

  return Response.json({ technician: created }, { status: 201 });
}
