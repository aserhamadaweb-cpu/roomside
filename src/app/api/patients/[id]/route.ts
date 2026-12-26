import { NextResponse } from "next/server";
import { getAuthenticatedDoctor, isValidUuid } from "@/lib/auth";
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
    return NextResponse.json({ error: "Invalid patient ID." }, { status: 400 });
  }
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};
  if (typeof body.full_name === "string" && body.full_name.trim()) {
    updates.full_name = body.full_name.trim();
  }
  if (body.age !== undefined) {
    const parsedAge =
      body.age !== null && String(body.age).trim() !== ""
        ? Math.max(0, Math.min(130, Math.round(Number(body.age))))
        : null;
    updates.age = Number.isFinite(parsedAge) ? parsedAge : null;
  }
  if (body.gender !== undefined) {
    const normalizedGender = String(body.gender ?? "").trim().toLowerCase();
    updates.gender =
      normalizedGender === "male" || normalizedGender === "female"
        ? normalizedGender
        : null;
  }
  for (const field of [
    "address",
    "occupation",
    "marital_status",
    "special_habits",
    "phone",
    "complaint",
    "blood_pressure",
    "temperature",
    "aus",
    "echo",
    "lab",
    "past_hx",
    "chronic_conditions",
    "allergies",
    "current_medications",
    "surgical_history",
    "diagnosis",
    "next_visit",
    "notes",
  ] as const) {
    if (typeof body[field] === "string") {
      updates[field] = String(body[field]).trim();
    }
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("patients")
    .update(updates)
    .eq("id", id)
    .eq("doctor_id", doctor.id)
    .select("*")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: "Patient not found." }, { status: 404 });
  }
  return NextResponse.json({ patient: data });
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
    return NextResponse.json({ error: "Invalid patient ID." }, { status: 400 });
  }
  const supabase = getSupabaseAdmin();
  const { error } = await supabase
    .from("patients")
    .delete()
    .eq("id", id)
    .eq("doctor_id", doctor.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
