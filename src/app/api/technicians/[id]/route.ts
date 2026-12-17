import { NextRequest } from "next/server";
import { execute, queryOne } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  await ensureSeeded();
  const { id } = await context.params;
  const techId = Number(id);
  const body = await request.json();

  const existing = await queryOne("SELECT * FROM technicians WHERE id = $1", [techId]);
  if (!existing) {
    return Response.json({ error: "Technician not found" }, { status: 404 });
  }

  const updates: string[] = [];
  const values: (string | number)[] = [];
  let idx = 1;

  if (typeof body.verified === "boolean" || typeof body.verified === "number") {
    updates.push(`verified = $${idx++}`);
    values.push(body.verified ? 1 : 0);
  }
  if (typeof body.available === "boolean" || typeof body.available === "number") {
    updates.push(`available = $${idx++}`);
    values.push(body.available ? 1 : 0);
  }
  if (typeof body.background_checked === "boolean" || typeof body.background_checked === "number") {
    updates.push(`background_checked = $${idx++}`);
    values.push(body.background_checked ? 1 : 0);
  }
  if (body.subscription_tier) {
    const tierMap: Record<string, { fee: number; rate: number }> = {
      Free: { fee: 0, rate: 0.15 },
      Pro: { fee: 2500, rate: 0.10 },
      Elite: { fee: 5000, rate: 0.07 },
    };
    const cfg = tierMap[body.subscription_tier];
    if (cfg) {
      updates.push(
        `subscription_tier = $${idx++}`,
        `subscription_fee = $${idx++}`,
        `commission_rate = $${idx++}`
      );
      values.push(body.subscription_tier, cfg.fee, cfg.rate);
    }
  }

  if (updates.length > 0) {
    values.push(techId);
    await execute(`UPDATE technicians SET ${updates.join(", ")} WHERE id = $${idx}`, values);
  }

  const updated = await queryOne("SELECT * FROM technicians WHERE id = $1", [techId]);
  return Response.json({ technician: updated });
}
