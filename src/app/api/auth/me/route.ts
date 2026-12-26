import { NextResponse } from "next/server";
import {
  DOCTOR_PROFILE_FULL_COLUMNS,
  getAuthenticatedDoctor,
  readVerifiedDoctorSession,
  verifyDoctorRowAndTrackLogin,
} from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import type { PatientRecord, PatientVisitRecord } from "@/types/clinical";

export async function GET(request: Request) {
  try {
    const session = await readVerifiedDoctorSession();
    if (!session) {
      return NextResponse.json(
        { doctor: null },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const url = new URL(request.url);
    const wantsPatients = url.searchParams.get("includePatients") === "1";
    const supabase = getSupabaseAdmin();

    if (!wantsPatients) {
      const { data } = await supabase
        .from("doctor_accounts")
        .select(DOCTOR_PROFILE_FULL_COLUMNS)
        .eq("id", session.doctorId)
        .single();
      const doctor = verifyDoctorRowAndTrackLogin(
        data as unknown as Record<string, unknown> | null,
        session.deviceId
      );
      return NextResponse.json(
        { doctor },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    // Single parallel network round-trip for doctor + first 50 patients (fast even at 50k+ patients!)
    const [docRes, patientsRes] = await Promise.all([
      supabase
        .from("doctor_accounts")
        .select(DOCTOR_PROFILE_FULL_COLUMNS)
        .eq("id", session.doctorId)
        .single(),
      supabase
        .from("patients")
        .select(
          "id, doctor_id, full_name, address, age, occupation, marital_status, special_habits, gender, phone, complaint, blood_pressure, temperature, aus, echo, lab, past_hx, chronic_conditions, allergies, current_medications, surgical_history, diagnosis, next_visit, notes, created_at, updated_at",
          { count: "exact" }
        )
        .eq("doctor_id", session.doctorId)
        .order("updated_at", { ascending: false })
        .limit(50),
    ]);

    const doctor = verifyDoctorRowAndTrackLogin(
      docRes.data as unknown as Record<string, unknown> | null,
      session.deviceId
    );
    if (!doctor) {
      return NextResponse.json(
        { doctor: null },
        { headers: { "Cache-Control": "no-store" } }
      );
    }
    if (!doctor.profile_completed) {
      return NextResponse.json(
        { doctor },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const pagePatients = (patientsRes.data as PatientRecord[]) ?? [];
    const totalPatientsCount = patientsRes.count ?? pagePatients.length;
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

    return NextResponse.json(
      { doctor, patients, totalPatientsCount },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { doctor: null },
      { headers: { "Cache-Control": "no-store" } }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const doctor = await getAuthenticatedDoctor({ includePhoto: true });
    if (!doctor) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    let body: {
      full_name_en?: string;
      full_name_ar?: string;
      specialty_en?: string;
      specialty_ar?: string;
      clinic_name?: string;
      photo_data_url?: string;
    };
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
    }

    const full_name_en = (body.full_name_en ?? "").trim();
    const full_name_ar = (body.full_name_ar ?? "").trim() || full_name_en;
    const specialty_en = (body.specialty_en ?? "").trim() || "Medical Clinic";
    const specialty_ar = (body.specialty_ar ?? "").trim() || specialty_en;
    const clinic_name = (body.clinic_name ?? "").trim();
    const photo_data_url =
      typeof body.photo_data_url === "string" &&
      body.photo_data_url.length <= 450_000
        ? body.photo_data_url
        : doctor.photo_data_url;

    if (!full_name_en) {
      return NextResponse.json(
        { error: "Doctor name is required." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("doctor_accounts")
      .update({
        full_name_en,
        full_name_ar,
        specialty_en,
        specialty_ar,
        clinic_name,
        photo_data_url,
        profile_completed: true,
      })
      .eq("id", doctor.id)
      .select(
        "id, username, is_active, profile_completed, full_name_en, full_name_ar, specialty_en, specialty_ar, clinic_name, photo_data_url, bound_device_id, bound_device_label, bound_at, last_login_at, created_at"
      )
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || "Failed to update profile." },
        { status: 500 }
      );
    }

    return NextResponse.json({ doctor: data });
  } catch (err) {
    console.error("[/api/auth/me PATCH] Error:", err);
    return NextResponse.json(
      { error: "Could not save profile." },
      { status: 500 }
    );
  }
}
