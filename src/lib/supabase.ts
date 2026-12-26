import type { PatientRecord, PatientVisitRecord } from "@/types/clinical";
import { formatLabPanelInline } from "@/lib/labPanel";

/**
 * Formats the doctor's manually-entered Patient Chart & Past Visits into a compact,
 * strictly READ-ONLY clinical context block for the AI (keeps token count tiny while
 * giving the AI full longitudinal awareness of comorbidities, allergies, current meds,
 * and past clinic visits).
 */
export function buildReadOnlyPatientHistoryContext(
  patient: PatientRecord | null,
  visits: PatientVisitRecord[]
): string {
  if (!patient) return "";

  const lines: string[] = [];
  const demoParts: string[] = [];
  if (patient.full_name?.trim()) {
    demoParts.push(`Name: ${patient.full_name.trim()}`);
  }
  if (patient.age !== null && patient.age !== undefined) {
    demoParts.push(`Age ${patient.age}`);
  }
  if (patient.gender) {
    demoParts.push(patient.gender === "male" ? "Male" : "Female");
  }
  if (patient.address?.trim()) {
    demoParts.push(`Residence: ${patient.address.trim()}`);
  }
  if (patient.marital_status?.trim()) {
    demoParts.push(patient.marital_status.trim());
  }
  if (patient.occupation?.trim()) {
    demoParts.push(`Occupation: ${patient.occupation.trim()}`);
  }
  lines.push(
    `PATIENT CHART (DOCTOR-ENTERED, STRICTLY READ-ONLY HISTORY):${demoParts.length ? ` ${demoParts.join(", ")}` : ""}`
  );
  if (patient.complaint?.trim()) {
    lines.push(`- Recorded Complaint: ${patient.complaint.trim()}`);
  }
  if (patient.special_habits?.trim()) {
    lines.push(`- Special Habits: ${patient.special_habits.trim()}`);
  }
  if (patient.blood_pressure?.trim() || patient.temperature?.trim()) {
    const vitals = [
      patient.blood_pressure?.trim() ? `BP: ${patient.blood_pressure.trim()}` : "",
      patient.temperature?.trim() ? `Temp: ${patient.temperature.trim()}` : "",
    ]
      .filter(Boolean)
      .join(" | ");
    lines.push(`- Vitals: ${vitals}`);
  }
  if (patient.aus?.trim()) {
    lines.push(`- AUS (Abdominal Ultrasound/Sonar): ${patient.aus.trim()}`);
  }
  if (patient.echo?.trim()) {
    lines.push(`- Echo: ${patient.echo.trim()}`);
  }
  if (patient.lab?.trim()) {
    lines.push(`- Lab Results: ${patient.lab.trim()}`);
  }
  if (patient.past_hx?.trim()) {
    lines.push(`- Past Hx: ${patient.past_hx.trim()}`);
  }
  if (patient.chronic_conditions?.trim()) {
    lines.push(`- Chronic Conditions: ${patient.chronic_conditions.trim()}`);
  }
  if (patient.allergies?.trim()) {
    lines.push(`- Allergies: ${patient.allergies.trim()}`);
  }
  if (patient.current_medications?.trim()) {
    lines.push(`- Medications: ${patient.current_medications.trim()}`);
  }
  if (patient.diagnosis?.trim()) {
    lines.push(`- Recorded Diagnosis: ${patient.diagnosis.trim()}`);
  }
  if (patient.surgical_history?.trim()) {
    lines.push(`- Past Surgeries / Procedures: ${patient.surgical_history.trim()}`);
  }
  if (patient.next_visit?.trim()) {
    lines.push(`- Next Visit: ${patient.next_visit.trim()}`);
  }
  if (patient.notes?.trim()) {
    lines.push(`- Doctor Chart Notes: ${patient.notes.trim()}`);
  }

  if (visits.length > 0) {
    lines.push(`- Previous Clinic Visits (most recent first):`);
    for (const v of visits.slice(0, 5)) {
      const parts = [`[${v.visit_date}] Dx: ${v.diagnosis}`];
      if (v.chief_complaint?.trim())
        parts.push(`MAIN Complaint: ${v.chief_complaint.trim()}`);
      if (v.conclusion?.trim())
        parts.push(`Conclusion: ${v.conclusion.trim()}`);
      if (v.blood_pressure?.trim())
        parts.push(`BP: ${v.blood_pressure.trim()}`);
      if (v.temperature?.trim())
        parts.push(`Temp: ${v.temperature.trim()}`);
      if (v.weight?.trim()) parts.push(`Weight: ${v.weight.trim()}`);
      if (v.previous_inv?.trim())
        parts.push(`Previous Inv: ${v.previous_inv.trim()}`);
      if (v.aus?.trim()) parts.push(`AUS: ${v.aus.trim()}`);
      if (v.echo?.trim()) parts.push(`Echo: ${v.echo.trim()}`);
      if (v.other_imaging?.trim())
        parts.push(`Other Imaging: ${v.other_imaging.trim()}`);
      const labVal = v.lab?.trim() || v.labs_and_imaging?.trim();
      if (labVal) parts.push(`LAB Summary: ${labVal}`);
      const structuredLabs = formatLabPanelInline(v.lab_panel);
      if (structuredLabs) parts.push(`LAST LAB Panel: ${structuredLabs}`);
      if (v.previous_ttt?.trim())
        parts.push(`Previous TTT: ${v.previous_ttt.trim()}`);
      if (v.prescribed_medications?.trim())
        parts.push(`TTT (Medications): ${v.prescribed_medications.trim()}`);
      if (v.requested_inv?.trim())
        parts.push(`Req (Requested Inv): ${v.requested_inv.trim()}`);
      if (v.next_visit?.trim()) parts.push(`F/P (Next Visit): ${v.next_visit.trim()}`);
      if (v.doctor_notes?.trim())
        parts.push(`Notes: ${v.doctor_notes.trim()}`);
      lines.push(`  • ${parts.join(" | ")}`);
    }
  }

  return lines.join("\n");
}
