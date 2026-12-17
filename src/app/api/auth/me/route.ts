import { NextResponse } from "next/server";
import { ensureSeeded } from "@/lib/seed";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  await ensureSeeded();
  const user = await getSessionUser();
  return NextResponse.json({ user });
}
