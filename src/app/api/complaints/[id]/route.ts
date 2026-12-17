import { NextRequest } from "next/server";
import { queryOne } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  await ensureSeeded();
  const { id } = await context.params;
  const complaintId = Number(id);
  const body = await request.json();

  const existing = await queryOne("SELECT * FROM complaints WHERE id = $1", [complaintId]);
  if (!existing) {
    return Response.json({ error: "Complaint not found" }, { status: 404 });
  }

  const updated = await queryOne(
    `UPDATE complaints SET
      status = COALESCE($1, status),
      resolution_notes = COALESCE($2, resolution_notes),
      revisit_required = COALESCE($3, revisit_required),
      revisit_status = COALESCE($4, revisit_status),
      technician_notice = COALESCE($5, technician_notice)
     WHERE id = $6
     RETURNING *`,
    [
      body.status ?? null,
      body.resolution_notes ?? null,
      typeof body.revisit_required === "number" ? body.revisit_required : null,
      body.revisit_status ?? null,
      body.technician_notice ?? null,
      complaintId,
    ]
  );

  return Response.json({ complaint: updated });
}
