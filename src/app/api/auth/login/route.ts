import { NextRequest, NextResponse } from "next/server";
import { queryOne } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import {
  verifyPassword,
  signSessionToken,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

export async function POST(request: NextRequest) {
  await ensureSeeded();
  const body = await request.json();

  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");

  if (!email || !password) {
    return NextResponse.json(
      { error: "Email and password are required." },
      { status: 400 }
    );
  }

  const user = await queryOne<{
    id: number;
    name: string;
    email: string;
    phone: string;
    password_hash: string;
    role: string;
    technician_id: number | null;
    city: string;
  }>("SELECT * FROM users WHERE LOWER(email) = $1", [email]);

  if (!user || !verifyPassword(password, user.password_hash)) {
    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 401 }
    );
  }

  const token = signSessionToken(user.id);
  const res = NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      technician_id: user.technician_id,
      city: user.city,
    },
  });

  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return res;
}
