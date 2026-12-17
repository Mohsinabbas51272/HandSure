import { NextRequest, NextResponse } from "next/server";
import { queryOne } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import {
  hashPassword,
  signSessionToken,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

export async function POST(request: NextRequest) {
  await ensureSeeded();
  const body = await request.json();

  const name = String(body.name || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const phone = String(body.phone || "").trim();
  const password = String(body.password || "");
  const role = body.role === "technician" ? "technician" : "customer";
  const city = String(body.city || "Lahore").trim();

  if (!name || !email || password.length < 4) {
    return NextResponse.json(
      { error: "Name, email, and password (min 4 chars) are required." },
      { status: 400 }
    );
  }

  const existing = await queryOne("SELECT id FROM users WHERE LOWER(email) = $1", [
    email,
  ]);
  if (existing) {
    return NextResponse.json(
      { error: "An account with this email already exists." },
      { status: 409 }
    );
  }

  let technicianId: number | null = null;
  if (role === "technician") {
    const category = String(body.category || "AC Technician");
    const area = String(body.area || "City Center").trim();
    const visitFee = Number(body.base_visit_fee ?? 500);
    const tier = String(body.subscription_tier || "Free");
    const tierMap: Record<string, { fee: number; rate: number }> = {
      Free: { fee: 0, rate: 0.15 },
      Pro: { fee: 2500, rate: 0.1 },
      Elite: { fee: 5000, rate: 0.07 },
    };
    const cfg = tierMap[tier] ?? tierMap.Free;

    const techInserted = await queryOne<{ id: number }>(
      `INSERT INTO technicians (
        name, phone, category, city, area, distance_km,
        verified, cnic_verified, background_checked, experience_years,
        bio, avatar_color, rating_avg, review_count, completed_jobs,
        base_visit_fee, hourly_rate, currency, services_json,
        subscription_tier, subscription_fee, commission_rate, available, is_demo
      ) VALUES ($1,$2,$3,$4,$5,2.0,0,1,0,$6,$7,'#059669',5.0,0,0,$8,$9,'PKR','[]',$10,$11,$12,1,0)
      RETURNING id`,
      [
        name,
        phone || "+92 300 0000000",
        category,
        city,
        area,
        Number(body.experience_years ?? 2),
        body.bio || `Verified-pending ${category} in ${area}, ${city}.`,
        visitFee,
        visitFee + 300,
        tier,
        cfg.fee,
        cfg.rate,
      ]
    );
    technicianId = techInserted?.id ?? null;
  }

  const userInserted = await queryOne<{ id: number }>(
    `INSERT INTO users (name, email, phone, password_hash, role, technician_id, city)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id`,
    [name, email, phone, hashPassword(password), role, technicianId, city]
  );

  const userId = userInserted?.id ?? 0;
  const token = signSessionToken(userId);

  const res = NextResponse.json(
    {
      user: {
        id: userId,
        name,
        email,
        phone,
        role,
        technician_id: technicianId,
        city,
      },
    },
    { status: 201 }
  );

  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return res;
}
