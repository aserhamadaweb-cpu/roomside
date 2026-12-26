import { NextResponse } from "next/server";
import {
  DOCTOR_PROFILE_LIGHT_COLUMNS,
  getAuthenticatedDoctor,
  readVerifiedDoctorSession,
  verifyDoctorRowAndTrackLogin,
} from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import type { PatientRecord, PatientVisitRecord } from "@/types/clinical";

const PATIENT_COLUMNS =
  "id, doctor_id, full_name, address, age, occupation, marital_status, special_habits, gender, phone, complaint, blood_pressure, temperature, aus, echo, lab, past_hx, chronic_conditions, allergies, current_medications, surgical_history, diagnosis, next_visit, notes, created_at, updated_at";

/**
 * Mirrors public.normalize_arabic_search() in PostgreSQL so Egyptian Arabic spelling
 * variations (أ/إ/آ -> ا, ة -> ه, ى -> ي, tashkeel, tatweel) ALWAYS match effortlessly.
 */
function normalizeArabicSearch(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[%_,()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function GET(request: Request) {
  const session = await readVerifiedDoctorSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const url = new URL(request.url);
  const normQ = normalizeArabicSearch((url.searchParams.get("q") ?? "").slice(0, 100));
  const tokens = normQ ? normQ.split(" ").filter(Boolean).slice(0, 5) : [];
  const normLetter = normalizeArabicSearch((url.searchParams.get("letter") ?? "").slice(0, 3)).slice(0, 1);
  const page = Math.max(1, Math.floor(Number(url.searchParams.get("page") ?? 1)) || 1);
  const limit = Math.min(
    100,
    Math.max(10, Math.floor(Number(url.searchParams.get("limit") ?? 50)) || 50)
  );
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  const supabase = getSupabaseAdmin();
  let patientsQuery = supabase
    .from("patients")
    .select(PATIENT_COLUMNS, { count: "exact" })
    .eq("doctor_id", session.doctorId);

  if (normLetter) {
    patientsQuery = patientsQuery.like("search_text", `${normLetter}%`);
  }
  for (const token of tokens) {
    patientsQuery = patientsQuery.ilike("search_text", `%${token}%`);
  }

  // Sort alphabetically by name when searching or browsing a letter, else most recently updated
  patientsQuery =
    tokens.length > 0 || normLetter
      ? patientsQuery.order("full_name", { ascending: true }).range(from, to)
      : patientsQuery.order("updated_at", { ascending: false }).range(from, to);

  const [docRes, patientsRes] = await Promise.all([
    supabase
      .from("doctor_accounts")
      .select(DOCTOR_PROFILE_LIGHT_COLUMNS)
      .eq("id", session.doctorId)
      .single(),
    patientsQuery,
  ]);

  const doctor = verifyDoctorRowAndTrackLogin(
    docRes.data as unknown as Record<string, unknown> | null,
    session.deviceId
  );
  if (!doctor) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  if (patientsRes.error) {
    return NextResponse.json(
      { error: patientsRes.error.message },
      { status: 500 }
    );
  }

  const pagePatients = (patientsRes.data as PatientRecord[]) ?? [];
  const totalCount = patientsRes.count ?? pagePatients.length;
  const pageIds = pagePatients.map((p) => p.id);

  const visitsByPatient = new Map<string, PatientVisitRecord[]>();
  if (pageIds.length > 0) {
    const visitsRes = await supabase
      .from("visits")
      .select("*")
      .eq("doctor_id", doctor.id)
      .in("patient_id", pageIds)
      .order("visit_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(pageIds.length * 10);

    for (const v of (visitsRes.data as PatientVisitRecord[]) ?? []) {
      const arr = visitsByPatient.get(v.patient_id) ?? [];
      arr.push(v);
      visitsByPatient.set(v.patient_id, arr);
    }
  }

  const patients = pagePatients.map((p) => {
    const pVisits = visitsByPatient.get(p.id) ?? [];
    return {
      ...p,
      lastVisit: pVisits[0] ?? null,
      visitCount: pVisits.length,
      visits: pVisits.slice(0, 25),
    };
  });

  const totalPages = Math.max(1, Math.ceil(totalCount / limit));

  return NextResponse.json(
    { patients, totalCount, page, totalPages, limit },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: Request) {
  const doctor = await getAuthenticatedDoctor();
  if (!doctor) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const full_name = String(body.full_name ?? "").trim();
  if (!full_name) {
    return NextResponse.json(
      { error: "Patient full name is required." },
      { status: 400 }
    );
  }

  const rawAge = body.age;
  const parsedAge =
    rawAge !== null && rawAge !== undefined && String(rawAge).trim() !== ""
      ? Math.max(0, Math.min(130, Math.round(Number(rawAge))))
      : null;

  const normalizedGender = String(body.gender ?? "").trim().toLowerCase();
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("patients")
    .insert({
      doctor_id: doctor.id,
      full_name,
      address: String(body.address ?? "").trim(),
      age: Number.isFinite(parsedAge) ? parsedAge : null,
      occupation: String(body.occupation ?? "").trim(),
      marital_status: String(body.marital_status ?? "").trim(),
      special_habits: String(body.special_habits ?? "").trim(),
      gender:
        normalizedGender === "male" || normalizedGender === "female"
          ? normalizedGender
          : null,
      phone: String(body.phone ?? "").trim(),
      complaint: String(body.complaint ?? "").trim(),
      blood_pressure: String(body.blood_pressure ?? "").trim(),
      temperature: String(body.temperature ?? "").trim(),
      aus: String(body.aus ?? "").trim(),
      echo: String(body.echo ?? "").trim(),
      lab: String(body.lab ?? "").trim(),
      past_hx: String(body.past_hx ?? "").trim(),
      chronic_conditions: String(body.chronic_conditions ?? "").trim(),
      allergies: String(body.allergies ?? "").trim(),
      current_medications: String(body.current_medications ?? "").trim(),
      surgical_history: String(body.surgical_history ?? "").trim(),
      diagnosis: String(body.diagnosis ?? "").trim(),
      next_visit: String(body.next_visit ?? "").trim(),
      notes: String(body.notes ?? "").trim(),
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ patient: data }, { status: 201 });
}
