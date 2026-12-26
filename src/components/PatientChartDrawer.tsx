"use client";

import { useEffect, useState } from "react";
import {
  X,
  Search,
  UserPlus,
  UserRound,
  FileText,
  Calendar,
  Plus,
  Pencil,
  Trash2,
  Check,
  ShieldCheck,
  ArrowLeft,
  Sparkles,
  AlertCircle,
  Loader2,
} from "lucide-react";
import type {
  ClinicalAnalysis,
  LanguageMode,
  PatientRecord,
  PatientVisitRecord,
} from "@/types/clinical";

interface PatientChartDrawerProps {
  open: boolean;
  lang: LanguageMode;
  activePatient: PatientRecord | null;
  activeVisits: PatientVisitRecord[];
  latestAnalysis?: ClinicalAnalysis | null;
  initialMode?: "list" | "new-patient" | "record-visit";
  onClose: () => void;
  onSelectPatient: (
    patient: PatientRecord | null,
    visits: PatientVisitRecord[]
  ) => void;
  onVisitsChanged: (visits: PatientVisitRecord[]) => void;
  onPatientUpdated: (patient: PatientRecord) => void;
}

const EMPTY_PATIENT_FORM = {
  full_name: "",
  age: "",
  gender: "" as "" | "male" | "female",
  phone: "",
  chronic_conditions: "",
  allergies: "",
  current_medications: "",
  surgical_history: "",
  notes: "",
};

const EMPTY_VISIT_FORM = {
  visit_date: new Date().toISOString().slice(0, 10),
  chief_complaint: "",
  diagnosis: "",
  labs_and_imaging: "",
  prescribed_medications: "",
  doctor_notes: "",
};

export function PatientChartDrawer({
  open,
  lang,
  activePatient,
  activeVisits,
  latestAnalysis,
  initialMode = "list",
  onClose,
  onSelectPatient,
  onVisitsChanged,
  onPatientUpdated,
}: PatientChartDrawerProps) {
  const isAr = lang === "ar";
  const [patients, setPatients] = useState<PatientRecord[]>([]);
  const [loadingPatients, setLoadingPatients] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [dbError, setDbError] = useState<string | null>(null);

  const [view, setView] = useState<
    "list" | "patient-form" | "chart" | "visit-form"
  >(() =>
    initialMode === "new-patient"
      ? "patient-form"
      : initialMode === "record-visit" && activePatient
        ? "visit-form"
        : activePatient
          ? "chart"
          : "list"
  );
  const [editingPatientId, setEditingPatientId] = useState<string | null>(null);
  const [patientForm, setPatientForm] = useState(EMPTY_PATIENT_FORM);
  const [savingPatient, setSavingPatient] = useState(false);

  const [editingVisitId, setEditingVisitId] = useState<string | null>(null);
  const [visitForm, setVisitForm] = useState(EMPTY_VISIT_FORM);
  const [savingVisit, setSavingVisit] = useState(false);

  const reloadPatients = async () => {
    setLoadingPatients(true);
    try {
      const res = await fetch("/api/patients");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load patients.");
      setPatients((data.patients as PatientRecord[]) ?? []);
      setDbError(null);
    } catch (err) {
      setDbError(err instanceof Error ? err.message : "Failed to load patients.");
    } finally {
      setLoadingPatients(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    fetch("/api/patients")
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (cancelled) return;
        if (!ok) setDbError(d.error || "Failed to load patients.");
        else setPatients((d.patients as PatientRecord[]) ?? []);
      })
      .finally(() => {
        if (!cancelled) setLoadingPatients(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  const loadVisits = async (patientId: string): Promise<PatientVisitRecord[]> => {
    const res = await fetch(`/api/patients/${patientId}/visits`);
    if (!res.ok) return [];
    const data = await res.json();
    return (data.visits as PatientVisitRecord[]) ?? [];
  };

  const handlePickPatient = async (patient: PatientRecord) => {
    const visits = await loadVisits(patient.id);
    onSelectPatient(patient, visits);
    setView("chart");
  };

  const openEditPatient = (p: PatientRecord) => {
    setEditingPatientId(p.id);
    setPatientForm({
      full_name: p.full_name,
      age: p.age !== null && p.age !== undefined ? String(p.age) : "",
      gender: p.gender ?? "",
      phone: p.phone ?? "",
      chronic_conditions: p.chronic_conditions ?? "",
      allergies: p.allergies ?? "",
      current_medications: p.current_medications ?? "",
      surgical_history: p.surgical_history ?? "",
      notes: p.notes ?? "",
    });
    setView("patient-form");
  };

  const handleSavePatient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientForm.full_name.trim()) return;
    setSavingPatient(true);
    setDbError(null);
    try {
      if (editingPatientId) {
        const res = await fetch(`/api/patients/${editingPatientId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patientForm),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to update patient.");
        onPatientUpdated(data.patient as PatientRecord);
        await reloadPatients();
        setView("chart");
      } else {
        const res = await fetch("/api/patients", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patientForm),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to create patient.");
        onSelectPatient(data.patient as PatientRecord, []);
        await reloadPatients();
        setView("chart");
      }
    } catch (err) {
      setDbError(err instanceof Error ? err.message : "Failed to save patient.");
    } finally {
      setSavingPatient(false);
    }
  };

  const handleDeletePatient = async (patient: PatientRecord) => {
    const confirmed = window.confirm(
      isAr
        ? `هل أنت متأكد من حذف ملف المريض "${patient.full_name}" وجميع زياراته نهائياً؟`
        : `Permanently delete patient "${patient.full_name}" and all of their visit history?`
    );
    if (!confirmed) return;
    const res = await fetch(`/api/patients/${patient.id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json();
      setDbError(data.error || "Failed to delete patient.");
      return;
    }
    onSelectPatient(null, []);
    await reloadPatients();
    setView("list");
  };

  const handleCopyAiDraftToVisit = () => {
    if (!latestAnalysis) return;
    const top1 = latestAnalysis.diseases?.[0]?.condition ?? "";
    const mp = latestAnalysis.managementPlan;
    const labsList = [
      ...(mp?.imagingAndProcedures ?? []).map((x) => x.name),
      ...(mp?.labTests ?? []).map((x) => x.name),
    ].join(", ");
    const medsList = (mp?.medications ?? [])
      .map(
        (m) =>
          `${m.genericName} — ${isAr ? m.typicalRegimenAr : m.typicalRegimenEn}`
      )
      .join("\n");

    setVisitForm((prev) => ({
      ...prev,
      chief_complaint:
        (isAr
          ? latestAnalysis.chiefComplaintAr
          : latestAnalysis.chiefComplaintEn) || prev.chief_complaint,
      diagnosis: top1 || prev.diagnosis,
      labs_and_imaging: labsList || prev.labs_and_imaging,
      prescribed_medications: medsList || prev.prescribed_medications,
      doctor_notes:
        (isAr ? latestAnalysis.conclusionAr : latestAnalysis.conclusionEn) ||
        prev.doctor_notes,
    }));
  };

  const handleSaveVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePatient || !visitForm.diagnosis.trim()) return;
    setSavingVisit(true);
    setDbError(null);
    try {
      const url = editingVisitId
        ? `/api/visits/${editingVisitId}`
        : `/api/patients/${activePatient.id}/visits`;
      const res = await fetch(url, {
        method: editingVisitId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(visitForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save visit.");
      const refreshed = await loadVisits(activePatient.id);
      onVisitsChanged(refreshed);
      setView("chart");
    } catch (err) {
      setDbError(err instanceof Error ? err.message : "Failed to save visit.");
    } finally {
      setSavingVisit(false);
    }
  };

  const handleDeleteVisit = async (visitId: string) => {
    if (!activePatient) return;
    const confirmed = window.confirm(
      isAr
        ? "هل أنت متأكد من حذف سجل هذه الزيارة نهائياً؟"
        : "Are you sure you want to permanently delete this visit record?"
    );
    if (!confirmed) return;
    const res = await fetch(`/api/visits/${visitId}`, { method: "DELETE" });
    if (res.ok) {
      const refreshed = await loadVisits(activePatient.id);
      onVisitsChanged(refreshed);
    }
  };

  if (!open) return null;

  const filteredPatients = patients.filter((p) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      p.full_name.toLowerCase().includes(q) ||
      (p.phone ?? "").toLowerCase().includes(q) ||
      (p.chronic_conditions ?? "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/35 backdrop-blur-[2px]">
      <div className="flex-1" onClick={onClose} aria-hidden="true" />
      <aside className="flex h-full w-full max-w-lg flex-col border-s border-border-hairline bg-surface shadow-2xl">
        <div className="flex items-center justify-between gap-2 border-b border-border-hairline bg-gradient-to-r from-surface via-surface to-clinical-50/45 px-5 py-4">
          <div className="flex items-center gap-2.5">
            {view !== "list" && (
              <button
                type="button"
                onClick={() =>
                  setView(
                    view === "visit-form" && activePatient ? "chart" : "list"
                  )
                }
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border-hairline bg-canvas text-ink-secondary transition hover:bg-clinical-50 hover:text-clinical-800"
                aria-label="Back"
              >
                <ArrowLeft className={`h-4 w-4 ${isAr ? "rotate-180" : ""}`} />
              </button>
            )}
            <div>
              <h2 className="text-sm font-bold text-ink">
                {isAr ? "سجل ملفات المرضى" : "Patient Medical Charts"}
              </h2>
              <p className="inline-flex items-center gap-1 text-[11px] text-clinical-700">
                <ShieldCheck className="h-3 w-3" />
                {isAr
                  ? "تعديل الطبيب فقط · قراءة فقط للذكاء الاصطناعي"
                  : "Doctor-only edits · AI strictly read-only"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border-hairline text-ink-muted transition hover:bg-canvas hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {dbError && (
            <div className="flex items-start gap-2 rounded-xl border border-alert-border bg-alert-bg p-3 text-xs text-alert-ink">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{dbError}</span>
            </div>
          )}

          {view === "list" && (
            <>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      isAr
                        ? "ابحث بالاسم أو رقم الهاتف..."
                        : "Search patient name or phone..."
                    }
                    className="w-full rounded-xl border border-border-hairline bg-canvas py-2.5 ps-9 pe-3 text-xs text-ink outline-none focus:border-clinical-600 focus:bg-surface"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingPatientId(null);
                    setPatientForm(EMPTY_PATIENT_FORM);
                    setView("patient-form");
                  }}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-clinical-800 px-3.5 py-2.5 text-xs font-semibold text-white transition hover:bg-clinical-900"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  {isAr ? "مريض جديد" : "New Patient"}
                </button>
              </div>

              {loadingPatients ? (
                <div className="py-12 text-center text-xs text-ink-muted">
                  <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin text-clinical-700" />
                  {isAr ? "جاري تحميل المرضى..." : "Loading patients..."}
                </div>
              ) : filteredPatients.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border-strong bg-canvas/60 p-8 text-center">
                  <UserRound className="mx-auto h-7 w-7 text-ink-muted" />
                  <p className="mt-2 text-xs font-semibold text-ink">
                    {isAr ? "لا يوجد مرضى مسجلين بعد" : "No patients found"}
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredPatients.map((p) => {
                    const isSelected = activePatient?.id === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => void handlePickPatient(p)}
                        className={`flex w-full cursor-pointer items-start justify-between gap-3 rounded-2xl border p-3.5 text-start transition ${
                          isSelected
                            ? "border-clinical-600 bg-clinical-50/70"
                            : "border-border-hairline bg-canvas/60 hover:border-clinical-300 hover:bg-surface"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-bold text-ink">
                              {p.full_name}
                            </span>
                            {isSelected && (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-clinical-800 px-2 py-0.5 text-[10px] font-semibold text-white">
                                <Check className="h-2.5 w-2.5" />
                                {isAr ? "محدد" : "Active"}
                              </span>
                            )}
                          </div>
                          {p.chronic_conditions && (
                            <p className="mt-1 line-clamp-1 text-[11px] font-medium text-clinical-800">
                              {p.chronic_conditions}
                            </p>
                          )}
                        </div>
                        <span className="shrink-0 text-[11px] font-semibold text-clinical-700">
                          {isAr ? "فتح" : "Open"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {view === "patient-form" && (
            <form onSubmit={handleSavePatient} className="space-y-3.5">
              <h3 className="text-sm font-bold text-ink">
                {editingPatientId
                  ? isAr
                    ? "تعديل بيانات المريض"
                    : "Edit Patient Profile"
                  : isAr
                    ? "إضافة مريض جديد"
                    : "New Patient Profile"}
              </h3>
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">
                  {isAr ? "اسم المريض بالكامل *" : "Full Name *"}
                </label>
                <input
                  type="text"
                  required
                  value={patientForm.full_name}
                  onChange={(e) =>
                    setPatientForm({ ...patientForm, full_name: e.target.value })
                  }
                  className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
                />
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">
                    {isAr ? "السن" : "Age"}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={130}
                    value={patientForm.age}
                    onChange={(e) =>
                      setPatientForm({ ...patientForm, age: e.target.value })
                    }
                    className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">
                    {isAr ? "النوع" : "Gender"}
                  </label>
                  <select
                    value={patientForm.gender}
                    onChange={(e) =>
                      setPatientForm({
                        ...patientForm,
                        gender: e.target.value as "" | "male" | "female",
                      })
                    }
                    className="w-full rounded-xl border border-border-strong bg-canvas px-2.5 py-2 text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
                  >
                    <option value="">—</option>
                    <option value="male">{isAr ? "ذكر" : "Male"}</option>
                    <option value="female">{isAr ? "أنثى" : "Female"}</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">
                    {isAr ? "الهاتف" : "Phone"}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={patientForm.phone}
                    onChange={(e) =>
                      setPatientForm({ ...patientForm, phone: e.target.value })
                    }
                    className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-sm text-ink outline-none focus:border-clinical-600 focus:bg-surface"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">
                  {isAr ? "الأمراض المزمنة" : "Chronic Conditions"}
                </label>
                <textarea
                  rows={2}
                  value={patientForm.chronic_conditions}
                  onChange={(e) =>
                    setPatientForm({
                      ...patientForm,
                      chronic_conditions: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-xs text-ink outline-none focus:border-clinical-600 focus:bg-surface"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">
                  {isAr ? "الأدوية الحالية" : "Current Medications"}
                </label>
                <textarea
                  rows={2}
                  value={patientForm.current_medications}
                  onChange={(e) =>
                    setPatientForm({
                      ...patientForm,
                      current_medications: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-xs text-ink outline-none focus:border-clinical-600 focus:bg-surface"
                />
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">
                    {isAr ? "الحساسية من الأدوية" : "Drug Allergies"}
                  </label>
                  <input
                    type="text"
                    value={patientForm.allergies}
                    onChange={(e) =>
                      setPatientForm({ ...patientForm, allergies: e.target.value })
                    }
                    className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-xs text-ink outline-none focus:border-clinical-600 focus:bg-surface"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">
                    {isAr ? "عمليات أو مناظير سابقة" : "Past Surgeries / Scopes"}
                  </label>
                  <input
                    type="text"
                    value={patientForm.surgical_history}
                    onChange={(e) =>
                      setPatientForm({
                        ...patientForm,
                        surgical_history: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-xs text-ink outline-none focus:border-clinical-600 focus:bg-surface"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={savingPatient}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-clinical-800 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-clinical-900 disabled:opacity-50"
              >
                {savingPatient && <Loader2 className="h-4 w-4 animate-spin" />}
                {isAr ? "حفظ ملف المريض" : "Save Patient Profile"}
              </button>
            </form>
          )}

          {view === "chart" && activePatient && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-clinical-200 bg-clinical-50/50 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-ink">
                      {activePatient.full_name}
                    </h3>
                    <p className="text-xs text-ink-muted">
                      {activePatient.age
                        ? `${activePatient.age} ${isAr ? "سنة" : "y/o"}`
                        : ""}
                      {activePatient.phone ? ` · ${activePatient.phone}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditPatient(activePatient)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-border-hairline bg-surface px-2.5 py-1 text-xs font-semibold text-clinical-800 hover:bg-clinical-100"
                    >
                      <Pencil className="h-3 w-3" />
                      {isAr ? "تعديل" : "Edit"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeletePatient(activePatient)}
                      title={isAr ? "حذف ملف المريض" : "Delete patient"}
                      className="inline-flex cursor-pointer items-center rounded-lg border border-border-hairline bg-surface p-1.5 text-ink-muted hover:border-alert-border hover:bg-alert-bg hover:text-alert-ink"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <div className="mt-3 space-y-1.5 text-xs">
                  {activePatient.chronic_conditions && (
                    <p>
                      <strong>{isAr ? "الأمراض المزمنة: " : "Chronic: "}</strong>
                      {activePatient.chronic_conditions}
                    </p>
                  )}
                  {activePatient.current_medications && (
                    <p>
                      <strong>{isAr ? "الأدوية الحالية: " : "Meds: "}</strong>
                      {activePatient.current_medications}
                    </p>
                  )}
                  {activePatient.allergies && (
                    <p className="text-alert-ink">
                      <strong>{isAr ? "الحساسية: " : "Allergies: "}</strong>
                      {activePatient.allergies}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <h4 className="inline-flex items-center gap-1.5 text-xs font-bold text-ink uppercase">
                  <FileText className="h-3.5 w-3.5 text-clinical-700" />
                  {isAr
                    ? `الزيارات السابقة (${activeVisits.length})`
                    : `Previous Visits (${activeVisits.length})`}
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    setEditingVisitId(null);
                    setVisitForm({
                      ...EMPTY_VISIT_FORM,
                      visit_date: new Date().toISOString().slice(0, 10),
                    });
                    setView("visit-form");
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-clinical-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-clinical-900"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {isAr ? "تسجيل زيارة" : "Add Visit"}
                </button>
              </div>

              <div className="space-y-3">
                {activeVisits.map((v) => (
                  <div
                    key={v.id}
                    className="rounded-2xl border border-border-hairline bg-canvas/70 p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        dir="ltr"
                        className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-clinical-800"
                      >
                        <Calendar className="h-3 w-3" />
                        {v.visit_date}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingVisitId(v.id);
                            setVisitForm({
                              visit_date: v.visit_date,
                              chief_complaint: v.chief_complaint,
                              diagnosis: v.diagnosis,
                              labs_and_imaging: v.labs_and_imaging,
                              prescribed_medications: v.prescribed_medications,
                              doctor_notes: v.doctor_notes,
                            });
                            setView("visit-form");
                          }}
                          className="cursor-pointer rounded p-1 text-ink-muted hover:bg-surface hover:text-clinical-800"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteVisit(v.id)}
                          className="cursor-pointer rounded p-1 text-ink-muted hover:bg-alert-bg hover:text-alert-ink"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                    <p className="mt-1.5 font-bold text-ink">{v.diagnosis}</p>
                    {v.chief_complaint && (
                      <p className="mt-1 text-ink-secondary">
                        {v.chief_complaint}
                      </p>
                    )}
                    {v.prescribed_medications && (
                      <p className="mt-1 whitespace-pre-line text-[11px] text-emerald-900">
                        <strong>{isAr ? "العلاج: " : "Rx: "}</strong>
                        {v.prescribed_medications}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {view === "visit-form" && activePatient && (
            <form onSubmit={handleSaveVisit} className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-ink">
                  {editingVisitId
                    ? isAr
                      ? "تعديل سجل الزيارة"
                      : "Edit Visit"
                    : isAr
                      ? `تسجيل زيارة — ${activePatient.full_name}`
                      : `Record Visit — ${activePatient.full_name}`}
                </h3>
                {latestAnalysis && !editingVisitId && (
                  <button
                    type="button"
                    onClick={handleCopyAiDraftToVisit}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-clinical-200 bg-clinical-50 px-2.5 py-1 text-[11px] font-semibold text-clinical-800"
                  >
                    <Sparkles className="h-3 w-3" />
                    {isAr ? "نسخ من AI" : "Fill from AI"}
                  </button>
                )}
              </div>
              <input
                type="date"
                dir="ltr"
                value={visitForm.visit_date}
                onChange={(e) =>
                  setVisitForm({ ...visitForm, visit_date: e.target.value })
                }
                className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-xs text-ink"
              />
              <input
                type="text"
                required
                placeholder={isAr ? "التشخيص النهائي *" : "Final Diagnosis *"}
                value={visitForm.diagnosis}
                onChange={(e) =>
                  setVisitForm({ ...visitForm, diagnosis: e.target.value })
                }
                className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-sm text-ink"
              />
              <input
                type="text"
                placeholder={isAr ? "الشكوى الرئيسية" : "Chief Complaint"}
                value={visitForm.chief_complaint}
                onChange={(e) =>
                  setVisitForm({ ...visitForm, chief_complaint: e.target.value })
                }
                className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-xs text-ink"
              />
              <textarea
                rows={2}
                placeholder={isAr ? "نتائج التحاليل والـ Sonar" : "Labs & Sonar"}
                value={visitForm.labs_and_imaging}
                onChange={(e) =>
                  setVisitForm({
                    ...visitForm,
                    labs_and_imaging: e.target.value,
                  })
                }
                className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-xs text-ink"
              />
              <textarea
                rows={3}
                placeholder={isAr ? "الروشتة والأدوية" : "Prescribed Medications"}
                value={visitForm.prescribed_medications}
                onChange={(e) =>
                  setVisitForm({
                    ...visitForm,
                    prescribed_medications: e.target.value,
                  })
                }
                className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-xs text-ink"
              />
              <textarea
                rows={2}
                placeholder={isAr ? "ملاحظات المتابعة" : "Doctor Notes"}
                value={visitForm.doctor_notes}
                onChange={(e) =>
                  setVisitForm({ ...visitForm, doctor_notes: e.target.value })
                }
                className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-xs text-ink"
              />
              <button
                type="submit"
                disabled={savingVisit}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-clinical-800 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
              >
                {savingVisit && <Loader2 className="h-4 w-4 animate-spin" />}
                {isAr ? "حفظ الزيارة" : "Save Visit"}
              </button>
            </form>
          )}
        </div>
      </aside>
    </div>
  );
}
