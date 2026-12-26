"use client";

import { useState } from "react";
import {
  ArrowLeft,
  Save,
  Check,
  Loader2,
  AlertCircle,
  AlertTriangle,
  Calendar,
  Plus,
  Pencil,
  Trash2,
  X,
  UserRound,
  Stethoscope,
  Pill,
  FlaskConical,
  FileText,
  Phone,
  ShieldCheck,
  ClipboardList,
  Activity,
  Thermometer,
  CalendarClock,
} from "lucide-react";
import type {
  LanguageMode,
  PatientRecord,
  PatientVisitRecord,
} from "@/types/clinical";
import { LabPanelEditor } from "@/components/LabPanelEditor";
import type { LabPanelData } from "@/lib/labPanel";

interface PatientDetailViewProps {
  lang: LanguageMode;
  patient: PatientRecord;
  visits: PatientVisitRecord[];
  onBack: () => void;
  onStartConsultation: (
    patient: PatientRecord,
    visits: PatientVisitRecord[]
  ) => void;
  onPatientUpdated: (patient: PatientRecord) => void;
  onVisitsUpdated: (visits: PatientVisitRecord[]) => void;
  onPatientDeleted: () => void;
}

interface VisitDraft {
  visit_date: string;
  chief_complaint: string;
  conclusion: string;
  blood_pressure: string;
  temperature: string;
  weight: string;
  previous_inv: string;
  aus: string;
  echo: string;
  other_imaging: string;
  lab: string;
  lab_panel: LabPanelData;
  diagnosis: string;
  previous_ttt: string;
  prescribed_medications: string;
  requested_inv: string;
  next_visit: string;
  doctor_notes: string;
}

function emptyVisitDraft(): VisitDraft {
  return {
    visit_date: new Date().toISOString().slice(0, 10),
    chief_complaint: "",
    conclusion: "",
    blood_pressure: "",
    temperature: "",
    weight: "",
    previous_inv: "",
    aus: "",
    echo: "",
    other_imaging: "",
    lab: "",
    lab_panel: {},
    diagnosis: "",
    previous_ttt: "",
    prescribed_medications: "",
    requested_inv: "",
    next_visit: "",
    doctor_notes: "",
  };
}

export function PatientDetailView({
  lang,
  patient,
  visits,
  onBack,
  onStartConsultation,
  onPatientUpdated,
  onVisitsUpdated,
  onPatientDeleted,
}: PatientDetailViewProps) {
  const isAr = lang === "ar";

  // FIXED Patient Profile State (stays stable across visits)
  const [fullName, setFullName] = useState(patient.full_name);
  const [address, setAddress] = useState(patient.address ?? "");
  const [age, setAge] = useState(patient.age !== null ? String(patient.age) : "");
  const [occupation, setOccupation] = useState(patient.occupation ?? "");
  const [maritalStatus, setMaritalStatus] = useState(patient.marital_status ?? "");
  const [specialHabits, setSpecialHabits] = useState(patient.special_habits ?? "");
  const [pastHx, setPastHx] = useState(
    patient.past_hx ||
      [patient.chronic_conditions, patient.surgical_history]
        .filter(Boolean)
        .join(" · ")
  );
  const [gender, setGender] = useState<"" | "male" | "female">(
    patient.gender ?? ""
  );
  const [phone, setPhone] = useState(patient.phone ?? "");
  const [allergies, setAllergies] = useState(patient.allergies ?? "");
  const [notes, setNotes] = useState(patient.notes ?? "");

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [deletingPatient, setDeletingPatient] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // PER-VISIT: Add manual visit state
  const [showAddVisit, setShowAddVisit] = useState(false);
  const [newVisit, setNewVisit] = useState<VisitDraft>(() => emptyVisitDraft());
  const [addingVisit, setAddingVisit] = useState(false);

  // PER-VISIT: Inline edit existing visit state
  const [editingVisitId, setEditingVisitId] = useState<string | null>(null);
  const [editVisit, setEditVisit] = useState<VisitDraft>(() => emptyVisitDraft());
  const [savingVisitId, setSavingVisitId] = useState<string | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setErrorMsg(isAr ? "اسم المريض مطلوب." : "Patient full name is required.");
      return;
    }
    setSavingProfile(true);
    setErrorMsg(null);
    setProfileSaved(false);
    try {
      const res = await fetch(`/api/patients/${patient.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName.trim(),
          address: address.trim(),
          age: age.trim() === "" ? null : Number(age),
          occupation: occupation.trim(),
          marital_status: maritalStatus.trim(),
          special_habits: specialHabits.trim(),
          past_hx: pastHx.trim(),
          chronic_conditions: pastHx.trim(),
          gender: gender || null,
          phone: phone.trim(),
          allergies: allergies.trim(),
          notes: notes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update patient.");
      onPatientUpdated(data.patient as PatientRecord);
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 3000);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to save patient info."
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleDeletePatient = async () => {
    const confirmed = window.confirm(
      isAr
        ? `هل أنت متأكد من حذف ملف المريض "${patient.full_name}" وجميع زياراته نهائياً؟`
        : `Permanently delete "${patient.full_name}" and all ${visits.length} recorded visit(s)?`
    );
    if (!confirmed) return;
    setDeletingPatient(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/patients/${patient.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to delete patient.");
      }
      onPatientDeleted();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to delete patient."
      );
      setDeletingPatient(false);
    }
  };

  const handleAddManualVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVisit.diagnosis.trim()) {
      setErrorMsg(isAr ? "التشخيص مطلوب لحفظ الزيارة." : "Diagnosis is required.");
      return;
    }
    setAddingVisit(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/patients/${patient.id}/visits`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          visit_date:
            newVisit.visit_date || new Date().toISOString().slice(0, 10),
          chief_complaint: newVisit.chief_complaint.trim(),
          conclusion: newVisit.conclusion.trim(),
          blood_pressure: newVisit.blood_pressure.trim(),
          temperature: newVisit.temperature.trim(),
          weight: newVisit.weight.trim(),
          previous_inv: newVisit.previous_inv.trim(),
          aus: newVisit.aus.trim(),
          echo: newVisit.echo.trim(),
          other_imaging: newVisit.other_imaging.trim(),
          lab: newVisit.lab.trim(),
          lab_panel: newVisit.lab_panel,
          labs_and_imaging: newVisit.lab.trim(),
          diagnosis: newVisit.diagnosis.trim(),
          previous_ttt: newVisit.previous_ttt.trim(),
          prescribed_medications: newVisit.prescribed_medications.trim(),
          requested_inv: newVisit.requested_inv.trim(),
          next_visit: newVisit.next_visit.trim(),
          doctor_notes: newVisit.doctor_notes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add visit.");
      onVisitsUpdated([data.visit as PatientVisitRecord, ...visits]);
      setNewVisit(emptyVisitDraft());
      setShowAddVisit(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save visit.");
    } finally {
      setAddingVisit(false);
    }
  };

  const startEditingVisit = (v: PatientVisitRecord) => {
    setEditingVisitId(v.id);
    setEditVisit({
      visit_date: v.visit_date,
      chief_complaint: v.chief_complaint ?? "",
      conclusion: v.conclusion ?? "",
      blood_pressure: v.blood_pressure ?? "",
      temperature: v.temperature ?? "",
      weight: v.weight ?? "",
      previous_inv: v.previous_inv ?? "",
      aus: v.aus ?? "",
      echo: v.echo ?? "",
      other_imaging: v.other_imaging ?? "",
      lab: v.lab || v.labs_and_imaging || "",
      lab_panel: v.lab_panel ?? {},
      diagnosis: v.diagnosis ?? "",
      previous_ttt: v.previous_ttt ?? "",
      prescribed_medications: v.prescribed_medications ?? "",
      requested_inv: v.requested_inv ?? "",
      next_visit: v.next_visit ?? "",
      doctor_notes: v.doctor_notes ?? "",
    });
  };

  const handleSaveEditedVisit = async (visitId: string) => {
    if (!editVisit.diagnosis.trim()) {
      setErrorMsg(isAr ? "التشخيص مطلوب." : "Diagnosis is required.");
      return;
    }
    setSavingVisitId(visitId);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/visits/${visitId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          visit_date: editVisit.visit_date,
          chief_complaint: editVisit.chief_complaint.trim(),
          conclusion: editVisit.conclusion.trim(),
          blood_pressure: editVisit.blood_pressure.trim(),
          temperature: editVisit.temperature.trim(),
          weight: editVisit.weight.trim(),
          previous_inv: editVisit.previous_inv.trim(),
          aus: editVisit.aus.trim(),
          echo: editVisit.echo.trim(),
          other_imaging: editVisit.other_imaging.trim(),
          lab: editVisit.lab.trim(),
          lab_panel: editVisit.lab_panel,
          labs_and_imaging: editVisit.lab.trim(),
          diagnosis: editVisit.diagnosis.trim(),
          previous_ttt: editVisit.previous_ttt.trim(),
          prescribed_medications: editVisit.prescribed_medications.trim(),
          requested_inv: editVisit.requested_inv.trim(),
          next_visit: editVisit.next_visit.trim(),
          doctor_notes: editVisit.doctor_notes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update visit.");
      const updated = data.visit as PatientVisitRecord;
      onVisitsUpdated(visits.map((v) => (v.id === visitId ? updated : v)));
      setEditingVisitId(null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to update visit."
      );
    } finally {
      setSavingVisitId(null);
    }
  };

  const handleDeleteVisit = async (visitId: string) => {
    const confirmed = window.confirm(
      isAr ? "حذف هذه الزيارة نهائياً؟" : "Delete this visit permanently?"
    );
    if (!confirmed) return;
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/visits/${visitId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete visit.");
      onVisitsUpdated(visits.filter((v) => v.id !== visitId));
      if (editingVisitId === visitId) setEditingVisitId(null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to delete visit."
      );
    }
  };

  const renderVisitFormFields = (
    draft: VisitDraft,
    setDraft: (next: VisitDraft) => void
  ) => (
    <div className="space-y-3.5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">
            {isAr ? "تاريخ الزيارة" : "Visit Date"}
          </label>
          <input
            type="date"
            dir="ltr"
            value={draft.visit_date}
            onChange={(e) => setDraft({ ...draft, visit_date: e.target.value })}
            className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-clinical-900">
            Blood Pressure
          </label>
          <input
            type="text"
            dir="ltr"
            value={draft.blood_pressure}
            onChange={(e) =>
              setDraft({ ...draft, blood_pressure: e.target.value })
            }
            placeholder="120/80 mmHg"
            className="w-full rounded-xl border border-clinical-200 bg-clinical-50/40 px-3 py-2 font-mono text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-clinical-900">
            Temperature
          </label>
          <input
            type="text"
            dir="ltr"
            value={draft.temperature}
            onChange={(e) =>
              setDraft({ ...draft, temperature: e.target.value })
            }
            placeholder="37.0 °C"
            className="w-full rounded-xl border border-clinical-200 bg-clinical-50/40 px-3 py-2 font-mono text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-clinical-900">
            Weight
          </label>
          <input
            type="text"
            dir="ltr"
            value={draft.weight}
            onChange={(e) => setDraft({ ...draft, weight: e.target.value })}
            placeholder="e.g., 78 kg"
            className="w-full rounded-xl border border-clinical-200 bg-clinical-50/40 px-3 py-2 font-mono text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">
            MAIN · {isAr ? "الشكوى الرئيسية" : "Main Complaint"}
          </label>
          <input
            type="text"
            value={draft.chief_complaint}
            onChange={(e) =>
              setDraft({ ...draft, chief_complaint: e.target.value })
            }
            placeholder="Patient's complaint for this visit..."
            className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">
            Conclusion · {isAr ? "الخلاصة" : "Clinical Conclusion"}
          </label>
          <input
            type="text"
            value={draft.conclusion}
            onChange={(e) =>
              setDraft({ ...draft, conclusion: e.target.value })
            }
            placeholder="Brief clinical conclusion..."
            className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">
            Previous Inv · {isAr ? "فحوصات سابقة" : "Prior Investigations"}
          </label>
          <textarea
            rows={2}
            value={draft.previous_inv}
            onChange={(e) =>
              setDraft({ ...draft, previous_inv: e.target.value })
            }
            placeholder="Prior EGD, CT, Labs brought by patient..."
            className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">
            AUS
          </label>
          <textarea
            rows={2}
            value={draft.aus}
            onChange={(e) => setDraft({ ...draft, aus: e.target.value })}
            placeholder="Abdominal Ultrasound / Sonar..."
            className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">
            ECHO
          </label>
          <textarea
            rows={2}
            value={draft.echo}
            onChange={(e) => setDraft({ ...draft, echo: e.target.value })}
            placeholder="EF%, valves..."
            className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">
            Other Imaging
          </label>
          <textarea
            rows={2}
            value={draft.other_imaging}
            onChange={(e) =>
              setDraft({ ...draft, other_imaging: e.target.value })
            }
            placeholder="CT, MRI, MRCP, X-Ray, Endoscopy..."
            className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-semibold text-ink">
            LAB · {isAr ? "ملخص التحاليل" : "General Lab Summary"}
          </label>
          <input
            type="text"
            value={draft.lab}
            onChange={(e) => setDraft({ ...draft, lab: e.target.value })}
            placeholder="Quick lab note (or expand the 46-field LAST LAB table below)..."
            className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
          />
        </div>
      </div>

      <LabPanelEditor
        lang={lang}
        value={draft.lab_panel}
        onChange={(nextPanel) => setDraft({ ...draft, lab_panel: nextPanel })}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-bold text-clinical-900">
            Diagnosis *
          </label>
          <input
            type="text"
            required
            value={draft.diagnosis}
            onChange={(e) => setDraft({ ...draft, diagnosis: e.target.value })}
            placeholder="Confirmed diagnosis..."
            className="w-full rounded-xl border border-clinical-200 bg-clinical-50/40 px-3 py-2 text-sm font-semibold text-ink outline-none focus:border-clinical-600 focus:bg-surface"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">
            F/P · {isAr ? "المتابعة القادمة" : "Next Visit"}
          </label>
          <input
            type="text"
            value={draft.next_visit}
            onChange={(e) => setDraft({ ...draft, next_visit: e.target.value })}
            placeholder={
              isAr ? "مثال: بعد أسبوعين أو 2026-12-31" : "e.g., After 2 weeks or 2026-12-31"
            }
            className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">
            Previous TTT · {isAr ? "العلاج السابق" : "Prior Treatment"}
          </label>
          <textarea
            rows={3}
            value={draft.previous_ttt}
            onChange={(e) =>
              setDraft({ ...draft, previous_ttt: e.target.value })
            }
            placeholder="Medications taken before this visit..."
            className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold text-clinical-900">
            TTT · {isAr ? "العلاج الموصوف" : "Medications"}
          </label>
          <textarea
            rows={3}
            value={draft.prescribed_medications}
            onChange={(e) =>
              setDraft({ ...draft, prescribed_medications: e.target.value })
            }
            placeholder="e.g., Controloc 40mg OD, Ganaton 50mg TID..."
            className="w-full rounded-xl border border-clinical-200 bg-clinical-50/40 px-3 py-2 text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">
            Req · {isAr ? "الفحوصات المطلوبة" : "Requested Inv"}
          </label>
          <textarea
            rows={3}
            value={draft.requested_inv}
            onChange={(e) =>
              setDraft({ ...draft, requested_inv: e.target.value })
            }
            placeholder="Labs, Ultrasound, Endoscopy requested..."
            className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold text-ink">
          {isAr ? "ملاحظات الطبيب" : "Doctor Notes"}
        </label>
        <textarea
          rows={2}
          value={draft.doctor_notes}
          onChange={(e) =>
            setDraft({ ...draft, doctor_notes: e.target.value })
          }
          className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
        />
      </div>
    </div>
  );

  return (
    <section className="mx-auto w-full max-w-6xl space-y-6">
      {/* Top Full-Width Patient Hero Header */}
      <div className="relative overflow-hidden rounded-3xl border border-clinical-200/70 bg-gradient-to-br from-surface via-surface to-clinical-50/60 p-6 shadow-[0_18px_48px_-26px_rgba(10,51,48,0.18)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border-hairline bg-canvas px-3.5 py-2 text-xs font-semibold text-ink-secondary transition hover:border-clinical-300 hover:text-clinical-900"
          >
            <ArrowLeft className={`h-3.5 w-3.5 ${isAr ? "rotate-180" : ""}`} />
            {isAr ? "العودة لقائمة المرضى" : "Back to All Patients"}
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onStartConsultation(patient, visits)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-b from-clinical-700 to-clinical-900 px-5 py-2.5 text-sm font-bold text-white shadow-[0_10px_24px_-8px_rgba(10,51,48,0.5)] transition hover:-translate-y-0.5 hover:brightness-110"
            >
              <Stethoscope className="h-4 w-4" />
              {isAr ? "بدء زيارة جديدة" : "Start Visit"}
            </button>
            <button
              type="button"
              disabled={deletingPatient}
              onClick={() => void handleDeletePatient()}
              title={isAr ? "حذف ملف المريض" : "Delete Patient"}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border border-border-hairline bg-canvas px-3.5 py-2.5 text-xs font-semibold text-ink-muted transition hover:border-alert-border hover:bg-alert-bg hover:text-alert-ink disabled:opacity-50"
            >
              {deletingPatient ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">
                {isAr ? "حذف المريض" : "Delete"}
              </span>
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-border-hairline/80 pt-5">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-clinical-200 bg-clinical-50 text-clinical-800">
            <UserRound className="h-7 w-7" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                {patient.full_name}
              </h1>
              <span className="rounded-full border border-clinical-200 bg-clinical-50 px-3 py-0.5 font-mono text-xs font-semibold text-clinical-900">
                {visits.length} {isAr ? "زيارة مسجلة" : "visit(s)"}
              </span>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-ink-secondary">
              {patient.age !== null && (
                <span>
                  {patient.age} {isAr ? "سنة" : "y/o"}
                </span>
              )}
              {patient.occupation && <span>· {patient.occupation}</span>}
              {patient.address && <span>· {patient.address}</span>}
              {patient.phone && (
                <span dir="ltr" className="inline-flex items-center gap-1 font-mono">
                  · <Phone className="h-3 w-3 text-clinical-700" />
                  {patient.phone}
                </span>
              )}
              <span className="inline-flex items-center gap-1 text-emerald-800">
                · <ShieldCheck className="h-3.5 w-3.5" />
                {isAr
                  ? "البيانات الثابتة على اليمين والزيارات المتغيرة على اليسار"
                  : "Fixed patient info on the left · Per-visit clinical sheet on the right"}
              </span>
            </div>
          </div>
        </div>

        {patient.allergies.trim() && (
          <div className="mt-4 flex items-center gap-2 rounded-2xl border border-alert-border bg-alert-bg px-4 py-2.5 text-xs font-semibold text-alert-ink">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              {isAr ? "حساسية مسجلة: " : "Recorded Allergies: "}
              {patient.allergies}
            </span>
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="flex items-center gap-2 rounded-2xl border border-alert-border bg-alert-bg px-4 py-3 text-xs font-medium text-alert-ink">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Main Spacious 2-Column Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN (4 cols): FIXED Patient Profile (Rarely Changes) */}
        <div className="lg:col-span-4">
          <form
            onSubmit={handleSaveProfile}
            className="rounded-3xl border border-border-hairline bg-surface p-6 shadow-2xs"
          >
            <div className="flex items-center justify-between gap-2 border-b border-border-hairline pb-4">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-ink">
                  <ClipboardList className="h-4 w-4 text-clinical-700" />
                  {isAr ? "الملف الثابت للمريض" : "Patient Profile (Fixed Info)"}
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {isAr
                    ? "بيانات ثابتة لا تتغير في كل زيارة."
                    : "Fixed demographics, habits & past history."}
                </p>
              </div>
              {profileSaved && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 ring-1 ring-emerald-200">
                  <Check className="h-3.5 w-3.5" />
                  {isAr ? "تم الحفظ" : "Saved"}
                </span>
              )}
            </div>

            <div className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">
                  {isAr ? "الاسم *" : "الاسم / Name *"}
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl border border-border-strong bg-canvas px-3.5 py-2 text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">
                  {isAr ? "العنوان · Residence" : "Residence"}
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={isAr ? "المحافظة / المدينة..." : "City / Area..."}
                  className="w-full rounded-xl border border-border-strong bg-canvas px-3.5 py-2 text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">
                    {isAr ? "السن" : "السن / Age"}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={130}
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="w-full rounded-xl border border-border-strong bg-canvas px-3.5 py-2 text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">
                    {isAr ? "المهنة" : "المهنة / Occupation"}
                  </label>
                  <input
                    type="text"
                    value={occupation}
                    onChange={(e) => setOccupation(e.target.value)}
                    className="w-full rounded-xl border border-border-strong bg-canvas px-3.5 py-2 text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">
                    Marital Status
                  </label>
                  <select
                    value={maritalStatus}
                    onChange={(e) => setMaritalStatus(e.target.value)}
                    className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
                  >
                    <option value="">{isAr ? "غير محدد" : "—"}</option>
                    <option value="Single">Single</option>
                    <option value="Married">Married</option>
                    <option value="Divorced">Divorced</option>
                    <option value="Widowed">Widowed</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">
                    {isAr ? "النوع" : "Gender"}
                  </label>
                  <select
                    value={gender}
                    onChange={(e) =>
                      setGender(e.target.value as "" | "male" | "female")
                    }
                    className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
                  >
                    <option value="">{isAr ? "غير محدد" : "—"}</option>
                    <option value="male">{isAr ? "ذكر" : "Male"}</option>
                    <option value="female">{isAr ? "أنثى" : "Female"}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">
                  Special Habits
                </label>
                <input
                  type="text"
                  value={specialHabits}
                  onChange={(e) => setSpecialHabits(e.target.value)}
                  placeholder="e.g., Smoker, Heavy Tea/Coffee..."
                  className="w-full rounded-xl border border-border-strong bg-canvas px-3.5 py-2 text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">
                  Past History
                </label>
                <textarea
                  rows={3}
                  value={pastHx}
                  onChange={(e) => setPastHx(e.target.value)}
                  placeholder="HTN, DM, HCV, Surgeries, Prior Endoscopy..."
                  className="w-full rounded-xl border border-border-strong bg-canvas px-3.5 py-2 text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-alert-ink">
                    Allergies
                  </label>
                  <input
                    type="text"
                    value={allergies}
                    onChange={(e) => setAllergies(e.target.value)}
                    placeholder="Penicillin, NSAIDs..."
                    className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">
                    {isAr ? "رقم الهاتف" : "Phone"}
                  </label>
                  <input
                    type="tel"
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="010..."
                    className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">
                  {isAr ? "ملاحظات عامة" : "General Notes"}
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-xl border border-border-strong bg-canvas px-3.5 py-2 text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
                />
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-clinical-800 px-5 py-3 text-sm font-bold text-white transition hover:bg-clinical-900 disabled:opacity-50"
              >
                {savingProfile ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {isAr ? "حفظ الملف الثابت" : "Save Patient Profile"}
              </button>
            </div>
          </form>
        </div>

        {/* RIGHT COLUMN (8 cols): PER-VISIT Clinical Sheets (Complaint, BP, Temp, AUS, Echo, Lab, Diagnosis, Medications, Next Visit) */}
        <div className="space-y-4 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border-hairline bg-surface px-6 py-4 shadow-2xs">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-ink">
                <Stethoscope className="h-4 w-4 text-clinical-700" />
                {isAr
                  ? `سجل الزيارات الكامل (${visits.length})`
                  : `Patient Visits (${visits.length})`}
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                {isAr
                  ? "كل زيارة تحتوي على الشكوى والضغط والحرارة و AUS و Echo و Lab والتشخيص والعلاج وموعد الزيارة القادمة."
                  : "Each visit stores Complaint, Blood Pressure, Temperature, AUS, Echo, Lab, Diagnosis, Medications & Next Visit."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddVisit((prev) => !prev)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-clinical-200 bg-clinical-50 px-3.5 py-2 text-xs font-bold text-clinical-900 transition hover:bg-clinical-100"
            >
              {showAddVisit ? (
                <>
                  <X className="h-3.5 w-3.5" />
                  {isAr ? "إغلاق" : "Cancel"}
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" />
                  {isAr ? "إضافة زيارة يدوياً" : "Add Manual Visit"}
                </>
              )}
            </button>
          </div>

          {/* Expandable Add Manual Visit Form */}
          {showAddVisit && (
            <form
              onSubmit={handleAddManualVisit}
              className="space-y-4 rounded-3xl border-2 border-clinical-200 bg-surface p-6 shadow-sm"
            >
              <h3 className="text-sm font-bold text-clinical-900">
                {isAr ? "تسجيل زيارة جديدة" : "Record a New Visit"}
              </h3>
              {renderVisitFormFields(newVisit, setNewVisit)}
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAddVisit(false)}
                  className="cursor-pointer rounded-xl border border-border-hairline px-4 py-2 text-xs font-semibold text-ink-secondary"
                >
                  {isAr ? "إلغاء" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={addingVisit}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-clinical-800 px-5 py-2 text-xs font-bold text-white hover:bg-clinical-900 disabled:opacity-50"
                >
                  {addingVisit && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  {isAr ? "حفظ الزيارة" : "Save Visit"}
                </button>
              </div>
            </form>
          )}

          {/* Visit Timeline Cards */}
          {visits.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-border-strong bg-surface p-12 text-center">
              <Calendar className="mx-auto h-9 w-9 text-clinical-300" />
              <p className="mt-3 text-sm font-bold text-ink">
                {isAr
                  ? "لا توجد زيارات مسجلة لهذا المريض بعد"
                  : "No visits recorded yet"}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {isAr
                  ? "اضغط على «بدء كشف جديد» بالأعلى أو أضف زيارة يدوياً."
                  : "Click Start Consultation above to record with AI, or add a manual visit."}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {visits.map((v) => {
                const isEditing = editingVisitId === v.id;
                const labValue = v.lab || v.labs_and_imaging || "";
                return (
                  <div
                    key={v.id}
                    className="rounded-3xl border border-border-hairline bg-surface p-6 shadow-2xs transition hover:border-clinical-200"
                  >
                    {isEditing ? (
                      <div className="space-y-4">
                        {renderVisitFormFields(editVisit, setEditVisit)}
                        <div className="flex justify-end gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => setEditingVisitId(null)}
                            className="cursor-pointer rounded-xl border border-border-hairline px-4 py-2 text-xs font-semibold text-ink-secondary"
                          >
                            {isAr ? "إلغاء" : "Cancel"}
                          </button>
                          <button
                            type="button"
                            disabled={savingVisitId === v.id}
                            onClick={() => void handleSaveEditedVisit(v.id)}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-clinical-800 px-5 py-2 text-xs font-bold text-white hover:bg-clinical-900 disabled:opacity-50"
                          >
                            {savingVisitId === v.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Save className="h-3.5 w-3.5" />
                            )}
                            {isAr ? "حفظ التعديل" : "Save Visit"}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                dir="ltr"
                                className="inline-flex items-center gap-1 rounded-full bg-clinical-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-clinical-900 ring-1 ring-clinical-200"
                              >
                                <Calendar className="h-3 w-3" />
                                {v.visit_date}
                              </span>
                              {v.blood_pressure && (
                                <span
                                  dir="ltr"
                                  className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-emerald-900 ring-1 ring-emerald-200"
                                >
                                  <Activity className="h-3 w-3" />
                                  BP: {v.blood_pressure}
                                </span>
                              )}
                              {v.temperature && (
                                <span
                                  dir="ltr"
                                  className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-amber-900 ring-1 ring-amber-200"
                                >
                                  <Thermometer className="h-3 w-3" />
                                  Temp: {v.temperature}
                                </span>
                              )}
                              {v.weight && (
                                <span
                                  dir="ltr"
                                  className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-purple-900 ring-1 ring-purple-200"
                                >
                                  Weight: {v.weight}
                                </span>
                              )}
                              {v.next_visit && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-900 ring-1 ring-sky-200">
                                  <CalendarClock className="h-3 w-3" />
                                  Next Visit: {v.next_visit}
                                </span>
                              )}
                            </div>
                            <h3 className="mt-2.5 text-base font-bold text-ink">
                              Diagnosis: {v.diagnosis}
                            </h3>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => startEditingVisit(v)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-border-hairline bg-canvas px-3 py-1.5 text-xs font-semibold text-ink-secondary hover:border-clinical-300 hover:text-clinical-900"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              {isAr ? "تعديل" : "Edit"}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteVisit(v.id)}
                              title={isAr ? "حذف الزيارة" : "Delete Visit"}
                              className="inline-flex cursor-pointer items-center rounded-xl border border-border-hairline bg-canvas p-1.5 text-ink-muted hover:border-alert-border hover:bg-alert-bg hover:text-alert-ink"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                          {v.chief_complaint && (
                            <div className="rounded-2xl border border-border-hairline bg-canvas/70 p-3.5">
                              <p className="font-semibold text-ink-muted uppercase">
                                MAIN · Complaint
                              </p>
                              <p className="mt-1 text-sm text-ink">
                                {v.chief_complaint}
                              </p>
                            </div>
                          )}
                          {v.conclusion && (
                            <div className="rounded-2xl border border-border-hairline bg-canvas/70 p-3.5">
                              <p className="font-semibold text-ink-muted uppercase">
                                Conclusion
                              </p>
                              <p className="mt-1 text-sm text-ink">
                                {v.conclusion}
                              </p>
                            </div>
                          )}
                          {v.previous_inv && (
                            <div className="rounded-2xl border border-border-hairline bg-canvas/70 p-3.5">
                              <p className="font-semibold text-ink-muted uppercase">
                                Previous Inv
                              </p>
                              <p className="mt-1 whitespace-pre-line text-sm text-ink">
                                {v.previous_inv}
                              </p>
                            </div>
                          )}
                          {v.aus && (
                            <div className="rounded-2xl border border-border-hairline bg-canvas/70 p-3.5">
                              <p className="font-semibold text-ink-muted uppercase">
                                AUS
                              </p>
                              <p className="mt-1 whitespace-pre-line text-sm text-ink">
                                {v.aus}
                              </p>
                            </div>
                          )}
                          {v.echo && (
                            <div className="rounded-2xl border border-border-hairline bg-canvas/70 p-3.5">
                              <p className="font-semibold text-ink-muted uppercase">
                                ECHO
                              </p>
                              <p className="mt-1 whitespace-pre-line text-sm text-ink">
                                {v.echo}
                              </p>
                            </div>
                          )}
                          {v.other_imaging && (
                            <div className="rounded-2xl border border-border-hairline bg-canvas/70 p-3.5">
                              <p className="font-semibold text-ink-muted uppercase">
                                Other Imaging
                              </p>
                              <p className="mt-1 whitespace-pre-line text-sm text-ink">
                                {v.other_imaging}
                              </p>
                            </div>
                          )}
                          {labValue && (
                            <div className="rounded-2xl border border-border-hairline bg-canvas/70 p-3.5">
                              <p className="flex items-center gap-1.5 font-semibold text-ink-muted uppercase">
                                <FlaskConical className="h-3.5 w-3.5 text-clinical-700" />
                                LAB Summary
                              </p>
                              <p className="mt-1 whitespace-pre-line text-sm text-ink">
                                {labValue}
                              </p>
                            </div>
                          )}
                          {v.previous_ttt && (
                            <div className="rounded-2xl border border-border-hairline bg-canvas/70 p-3.5">
                              <p className="flex items-center gap-1.5 font-semibold text-ink-muted uppercase">
                                <Pill className="h-3.5 w-3.5 text-ink-muted" />
                                Previous TTT
                              </p>
                              <p className="mt-1 whitespace-pre-line text-sm text-ink">
                                {v.previous_ttt}
                              </p>
                            </div>
                          )}
                          {v.prescribed_medications && (
                            <div className="rounded-2xl border border-border-hairline bg-canvas/70 p-3.5">
                              <p className="flex items-center gap-1.5 font-semibold text-ink-muted uppercase">
                                <Pill className="h-3.5 w-3.5 text-clinical-700" />
                                TTT · Medications
                              </p>
                              <p className="mt-1 whitespace-pre-line text-sm text-ink">
                                {v.prescribed_medications}
                              </p>
                            </div>
                          )}
                          {v.requested_inv && (
                            <div className="rounded-2xl border border-clinical-200/80 bg-clinical-50/40 p-3.5">
                              <p className="flex items-center gap-1.5 font-semibold text-clinical-800 uppercase">
                                <FlaskConical className="h-3.5 w-3.5 text-clinical-700" />
                                Req · Requested Investigations
                              </p>
                              <p className="mt-1 whitespace-pre-line text-sm text-ink">
                                {v.requested_inv}
                              </p>
                            </div>
                          )}
                          {v.lab_panel && Object.keys(v.lab_panel).length > 0 && (
                            <div className="sm:col-span-2">
                              <LabPanelEditor
                                lang={lang}
                                value={v.lab_panel}
                                readOnly
                              />
                            </div>
                          )}
                          {v.doctor_notes && (
                            <div className="rounded-2xl border border-border-hairline bg-canvas/70 p-3.5 sm:col-span-2">
                              <p className="flex items-center gap-1.5 font-semibold text-ink-muted uppercase">
                                <FileText className="h-3.5 w-3.5 text-clinical-700" />
                                {isAr ? "ملاحظات الطبيب" : "Doctor Notes"}
                              </p>
                              <p className="mt-1 whitespace-pre-line text-sm text-ink">
                                {v.doctor_notes}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
