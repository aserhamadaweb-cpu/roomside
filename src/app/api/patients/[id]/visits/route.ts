import { after, NextResponse } from "next/server";
import {
  DOCTOR_PROFILE_LIGHT_COLUMNS,
  isValidUuid,
  readVerifiedDoctorSession,
  verifyDoctorRowAndTrackLogin,
} from "@/lib/auth";
import { sanitizeLabPanel } from "@/lib/labPanel";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await readVerifiedDoctorSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid patient ID." }, { status: 400 });
  }
  const supabase = getSupabaseAdmin();
  const [docRes, visitsRes] = await Promise.all([
    supabase
      .from("doctor_accounts")
      .select(DOCTOR_PROFILE_LIGHT_COLUMNS)
      .eq("id", session.doctorId)
      .single(),
    supabase
      .from("visits")
      .select("*")
      .eq("patient_id", id)
      .eq("doctor_id", session.doctorId)
      .order("visit_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  const doctor = verifyDoctorRowAndTrackLogin(
    docRes.data as unknown as Record<string, unknown> | null,
    session.deviceId
  );
  if (!doctor) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (visitsRes.error) {
    return NextResponse.json({ error: visitsRes.error.message }, { status: 500 });
  }
  return NextResponse.json({ visits: visitsRes.data ?? [] });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await readVerifiedDoctorSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  const { id: patientId } = await context.params;
  if (!isValidUuid(patientId)) {
    return NextResponse.json({ error: "Invalid patient ID." }, { status: 400 });
  }
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const diagnosis = String(body.diagnosis ?? "").trim();
  if (!diagnosis) {
    return NextResponse.json(
      { error: "Diagnosis is required." },
      { status: 400 }
    );
  }

  const supabase = getSupabaseAdmin();
  // Validate doctor auth + patient ownership in a single parallel DB round-trip!
  const [docRes, patRes] = await Promise.all([
    supabase
      .from("doctor_accounts")
      .select(DOCTOR_PROFILE_LIGHT_COLUMNS)
      .eq("id", session.doctorId)
      .single(),
    supabase
      .from("patients")
      .select("id")
      .eq("id", patientId)
      .eq("doctor_id", session.doctorId)
      .maybeSingle(),
  ]);

  const doctor = verifyDoctorRowAndTrackLogin(
    docRes.data as unknown as Record<string, unknown> | null,
    session.deviceId
  );
  if (!doctor) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!patRes.data) {
    return NextResponse.json({ error: "Patient not found." }, { status: 404 });
  }

  const labText = String(body.lab ?? body.labs_and_imaging ?? "").trim();
  const labPanel = sanitizeLabPanel(body.lab_panel);
  const { data: visit, error } = await supabase
    .from("visits")
    .insert({
      patient_id: patientId,
      doctor_id: doctor.id,
      visit_date:
        String(body.visit_date ?? "").trim() ||
        new Date().toISOString().slice(0, 10),
      chief_complaint: String(body.chief_complaint ?? "").trim(),
      conclusion: String(body.conclusion ?? "").trim(),
      blood_pressure: String(body.blood_pressure ?? "").trim(),
      temperature: String(body.temperature ?? "").trim(),
      weight: String(body.weight ?? "").trim(),
      aus: String(body.aus ?? "").trim(),
      echo: String(body.echo ?? "").trim(),
      other_imaging: String(body.other_imaging ?? "").trim(),
      previous_inv: String(body.previous_inv ?? "").trim(),
      lab: labText,
      lab_panel: labPanel,
      diagnosis,
      labs_and_imaging: labText,
      previous_ttt: String(body.previous_ttt ?? "").trim(),
      prescribed_medications: String(body.prescribed_medications ?? "").trim(),
      requested_inv: String(body.requested_inv ?? "").trim(),
      next_visit: String(body.next_visit ?? "").trim(),
      doctor_notes: String(body.doctor_notes ?? "").trim(),
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Touch patient updated_at in background so Save Visit returns immediately!
  try {
    after(async () => {
      await supabase
        .from("patients")
        .update({ updated_at: new Date().toISOString() })
        .eq("id", patientId)
        .eq("doctor_id", doctor.id);
    });
  } catch {
    void supabase
      .from("patients")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", patientId)
      .eq("doctor_id", doctor.id);
  }

  return NextResponse.json({ visit }, { status: 201 });
}
