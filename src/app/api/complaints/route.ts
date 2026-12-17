import { NextRequest } from "next/server";
import { queryOne } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { classifyComplaint } from "@/lib/ai-classifier";
import { getSessionUser } from "@/lib/auth";
import { queryAll } from "@/lib/db";

export async function GET(request: NextRequest) {
  await ensureSeeded();
  const { searchParams } = new URL(request.url);
  const scope = searchParams.get("scope");

  let sql = "SELECT * FROM complaints WHERE 1=1";
  const params: (string | number)[] = [];
  let idx = 1;

  if (scope === "me") {
    const user = await getSessionUser();
    if (!user) {
      return Response.json({ complaints: [] });
    }
    if (user.role === "customer") {
      sql += ` AND user_id = $${idx++}`;
      params.push(user.id);
    } else if (user.role === "technician") {
      sql += ` AND LOWER(technician_name) = LOWER($${idx++})`;
      params.push(user.name);
    }
  } else if (scope === "registered") {
    sql += " AND user_id IS NOT NULL";
  }

  sql += " ORDER BY id DESC";
  const rows = await queryAll(sql, params);
  return Response.json({ complaints: rows });
}

export async function POST(request: NextRequest) {
  await ensureSeeded();
  const body = await request.json();

  if (!body.description || String(body.description).trim().length < 5) {
    return Response.json(
      { error: "Please provide a detailed complaint description." },
      { status: 400 }
    );
  }

  const sessionUser = await getSessionUser();
  const ai = classifyComplaint(String(body.description));
  const maxRow = await queryOne<{ maxid: number }>(
    "SELECT COALESCE(MAX(id), 0) as maxid FROM complaints"
  );
  let seq = 201 + Number(maxRow?.maxid ?? 0);
  let ticketCode = `CMP-${seq}`;
  while (await queryOne("SELECT 1 FROM complaints WHERE ticket_code = $1", [ticketCode])) {
    seq += 1;
    ticketCode = `CMP-${seq}`;
  }
  const initialStatus = ai.severity === "Critical" ? "Escalated" : "Open";

  const created = await queryOne(
    `INSERT INTO complaints (
      ticket_code, booking_code, customer_name, technician_name, description,
      ai_category, ai_severity, ai_confidence, ai_suggested_action, ai_routed_team, ai_keywords,
      status, user_id, resolution_notes
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'')
    RETURNING *`,
    [
      ticketCode,
      body.booking_code || null,
      body.customer_name || sessionUser?.name || "Customer",
      body.technician_name || null,
      String(body.description).trim(),
      ai.category,
      ai.severity,
      ai.confidence,
      ai.suggestedAction,
      ai.routedTeam,
      JSON.stringify(ai.keywords),
      initialStatus,
      sessionUser?.id ?? null,
    ]
  );

  return Response.json({ complaint: created, classification: ai }, { status: 201 });
}
