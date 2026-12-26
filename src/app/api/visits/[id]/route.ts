import { NextResponse } from "next/server";
import { getAuthenticatedDoctor, isValidUuid } from "@/lib/auth";
import { sanitizeLabPanel } from "@/lib/labPanel";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const doctor = await getAuthenticatedDoctor();
  if (!doctor) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid visit ID." }, { status: 400 });
  }
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};
  for (const field of [
    "visit_date",
    "chief_complaint",
    "conclusion",
    "blood_pressure",
    "temperature",
    "weight",
    "aus",
    "echo",
    "other_imaging",
    "previous_inv",
    "lab",
    "diagnosis",
    "labs_and_imaging",
    "previous_ttt",
    "prescribed_medications",
    "requested_inv",
    "next_visit",
    "doctor_notes",
  ] as const) {
    if (typeof body[field] === "string") {
      updates[field] = String(body[field]).trim();
    }
  }
  if (body.lab_panel !== undefined) {
    updates.lab_panel = sanitizeLabPanel(body.lab_panel);
  }
  if (typeof updates.lab === "string" && updates.labs_and_imaging === undefined) {
    updates.labs_and_imaging = updates.lab;
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("visits")
    .update(updates)
    .eq("id", id)
    .eq("doctor_id", doctor.id)
    .select("*")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: "Visit not found." }, { status: 404 });
  }
  return NextResponse.json({ visit: data });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const doctor = await getAuthenticatedDoctor();
  if (!doctor) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid visit ID." }, { status: 400 });
  }
  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from("visits")
    .delete()
    .eq("id", id)
    .eq("doctor_id", doctor.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
