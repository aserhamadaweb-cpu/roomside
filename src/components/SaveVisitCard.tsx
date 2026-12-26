"use client";

import { useEffect, useRef, useState } from "react";
import {
  Save,
  CheckCircle2,
  Sparkles,
  UserPlus,
  UserCheck,
  AlertCircle,
  Loader2,
} from "lucide-react";
import type {
  ClinicalAnalysis,
  LanguageMode,
  PatientRecord,
  PatientVisitRecord,
  TranscriptLine,
} from "@/types/clinical";
import { LabPanelEditor } from "@/components/LabPanelEditor";
import { countFilledLabs, type LabPanelData } from "@/lib/labPanel";
import type { TypeChatPrefillDraft } from "@/components/TypeAnalyzeWorkspace";

interface SaveVisitCardProps {
  lang: LanguageMode;
  activePatient: PatientRecord | null;
  analysis?: ClinicalAnalysis | null;
  transcript?: TranscriptLine[];
  initialDraftOverride?: TypeChatPrefillDraft | null;
  onSavedAndReturn: (
    savedPatient: PatientRecord,
    savedVisit: PatientVisitRecord
  ) => void;
}

function buildInitialVisitDraft(
  analysis: ClinicalAnalysis | null | undefined,
  isAr: boolean,
  override?: TypeChatPrefillDraft | null
) {
  const top1 = analysis?.diseases?.[0]?.condition ?? "";
  const mp = analysis?.managementPlan;
  const labsAndImaging = [
    ...(mp?.imagingAndProcedures ?? []).map((x) => x.name),
    ...(mp?.labTests ?? []).map((x) => x.name),
  ].join(", ");
  const prescribedMeds = (mp?.medications ?? [])
    .map(
      (m) =>
        `${m.genericName} — ${isAr ? m.typicalRegimenAr : m.typicalRegimenEn}`
    )
    .join("\n");

  const finalLab = override?.lab ?? "";
  const finalReq = override?.requested_inv ?? labsAndImaging;
  const aiConclusion = isAr
    ? analysis?.conclusionAr || analysis?.conclusionEn || ""
    : analysis?.conclusionEn || analysis?.conclusionAr || "";

  return {
    visit_date: new Date().toISOString().slice(0, 10),
    chief_complaint:
      override?.chief_complaint ??
      (isAr
        ? analysis?.chiefComplaintAr || analysis?.chiefComplaintEn || ""
        : analysis?.chiefComplaintEn || analysis?.chiefComplaintAr || ""),
    conclusion: override?.conclusion ?? aiConclusion,
    blood_pressure: override?.blood_pressure ?? "",
    temperature: override?.temperature ?? "",
    weight: override?.weight ?? "",
    previous_inv: override?.previous_inv ?? "",
    aus: override?.aus ?? "",
    echo: override?.echo ?? "",
    other_imaging: override?.other_imaging ?? "",
    lab: finalLab,
    lab_panel: (override?.lab_panel ?? {}) as LabPanelData,
    diagnosis: override?.diagnosis ?? top1,
    labs_and_imaging: finalLab || finalReq,
    previous_ttt: override?.previous_ttt ?? "",
    prescribed_medications: override?.prescribed_medications ?? prescribedMeds,
    requested_inv: finalReq,
    next_visit: override?.next_visit ?? "",
    doctor_notes: override?.doctor_notes ?? "",
  };
}

export function SaveVisitCard({
  lang,
  activePatient,
  analysis,
  transcript,
  initialDraftOverride,
  onSavedAndReturn,
}: SaveVisitCardProps) {
  const isAr = lang === "ar";
  const isAiAssisted = Boolean(analysis || initialDraftOverride);
  const [aiExtractingLabs, setAiExtractingLabs] = useState(false);
  const [aiFilledLabCount, setAiFilledLabCount] = useState(() =>
    countFilledLabs(initialDraftOverride?.lab_panel)
  );
  const extractedTranscriptRef = useRef(false);

  const [patientForm, setPatientForm] = useState(() => ({
    full_name: activePatient?.full_name || initialDraftOverride?.full_name || "",
    address: activePatient?.address || initialDraftOverride?.address || "",
    age:
      activePatient?.age !== null && activePatient?.age !== undefined
        ? String(activePatient.age)
        : initialDraftOverride?.age || "",
    occupation:
      activePatient?.occupation || initialDraftOverride?.occupation || "",
    marital_status:
      activePatient?.marital_status ||
      initialDraftOverride?.marital_status ||
      "",
    special_habits:
      activePatient?.special_habits ||
      initialDraftOverride?.special_habits ||
      "",
    past_hx:
      activePatient?.past_hx ||
      activePatient?.chronic_conditions ||
      initialDraftOverride?.past_hx ||
      "",
    gender: (activePatient?.gender ||
      initialDraftOverride?.gender ||
      "") as "" | "male" | "female",
    phone: activePatient?.phone || initialDraftOverride?.phone || "",
    allergies: activePatient?.allergies || initialDraftOverride?.allergies || "",
  }));

  const [visitForm, setVisitForm] = useState(() =>
    buildInitialVisitDraft(analysis, isAr, initialDraftOverride)
  );
  const [saving, setSaving] = useState(false);
  const [savedDone, setSavedDone] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // When coming from Record & Analyze, silently extract spoken vitals, AUS/Echo, Previous Inv/TTT & 46-field LAST LAB values!
  useEffect(() => {
    if (
      extractedTranscriptRef.current ||
      initialDraftOverride ||
      !transcript ||
      transcript.length === 0
    ) {
      return;
    }
    extractedTranscriptRef.current = true;
    let cancelled = false;
    setAiExtractingLabs(true);

    fetch("/api/extract-visit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lang,
        messages: transcript.map((t) => ({
          role: t.speaker === "doctor" ? "doctor" : "patient",
          content: t.textAr,
        })),
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data?.draft) return;
        const d = data.draft as TypeChatPrefillDraft;
        // Fill ONLY empty fields so we never overwrite anything the doctor already typed!
        setPatientForm((prev) => ({
          full_name: prev.full_name || d.full_name || "",
          address: prev.address || d.address || "",
          age: prev.age || d.age || "",
          occupation: prev.occupation || d.occupation || "",
          marital_status: prev.marital_status || d.marital_status || "",
          special_habits: prev.special_habits || d.special_habits || "",
          past_hx: prev.past_hx || d.past_hx || "",
          gender: prev.gender || d.gender || "",
          phone: prev.phone || d.phone || "",
          allergies: prev.allergies || d.allergies || "",
        }));
        setVisitForm((prev) => {
          const mergedPanel: LabPanelData = {
            ...(d.lab_panel ?? {}),
            ...(prev.lab_panel ?? {}),
          };
          const extractedCount = countFilledLabs(d.lab_panel);
          if (extractedCount > 0) setAiFilledLabCount(extractedCount);
          return {
            ...prev,
            blood_pressure: prev.blood_pressure || d.blood_pressure || "",
            temperature: prev.temperature || d.temperature || "",
            weight: prev.weight || d.weight || "",
            previous_inv: prev.previous_inv || d.previous_inv || "",
            aus: prev.aus || d.aus || "",
            echo: prev.echo || d.echo || "",
            other_imaging: prev.other_imaging || d.other_imaging || "",
            lab: prev.lab || d.lab || "",
            previous_ttt: prev.previous_ttt || d.previous_ttt || "",
            next_visit: prev.next_visit || d.next_visit || "",
            lab_panel: mergedPanel,
          };
        });
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setAiExtractingLabs(false);
      });

    return () => {
      cancelled = true;
    };
  }, [transcript, initialDraftOverride, lang]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!activePatient && !patientForm.full_name.trim()) {
      setErrorMsg(
        isAr
          ? "يرجى إدخال اسم المريض الجديد قبل الحفظ."
          : "Please enter the new patient's full name before saving."
      );
      return;
    }
    if (!visitForm.diagnosis.trim()) {
      setErrorMsg(
        isAr
          ? "يرجى إدخال التشخيص النهائي قبل الحفظ."
          : "Please enter the confirmed diagnosis before saving."
      );
      return;
    }

    setSaving(true);
    try {
      let targetPatient = activePatient;

      if (!targetPatient) {
        const pRes = await fetch("/api/patients", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...patientForm,
            chronic_conditions: patientForm.past_hx,
          }),
        });
        const pData = await pRes.json();
        if (!pRes.ok) throw new Error(pData.error || "Failed to save patient.");
        targetPatient = pData.patient as PatientRecord;
      } else if (
        patientForm.past_hx.trim() !==
          (targetPatient.past_hx || targetPatient.chronic_conditions || "") ||
        patientForm.allergies.trim() !== (targetPatient.allergies ?? "")
      ) {
        const uRes = await fetch(`/api/patients/${targetPatient.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            past_hx: patientForm.past_hx,
            chronic_conditions: patientForm.past_hx,
            allergies: patientForm.allergies,
          }),
        });
        const uData = await uRes.json();
        if (uRes.ok && uData.patient) {
          targetPatient = uData.patient as PatientRecord;
        }
      }

      const vRes = await fetch(`/api/patients/${targetPatient.id}/visits`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(visitForm),
      });
      const vData = await vRes.json();
      if (!vRes.ok) throw new Error(vData.error || "Failed to save visit.");

      setSavedDone(true);
      setTimeout(() => {
        onSavedAndReturn(targetPatient!, vData.visit as PatientVisitRecord);
      }, 220);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to save visit record."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="overflow-hidden rounded-3xl border border-clinical-200 bg-surface shadow-[0_14px_38px_-20px_rgba(10,51,48,0.18)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-clinical-200/80 bg-gradient-to-r from-clinical-50/90 to-emerald-50/50 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-clinical-800 text-white">
            {activePatient ? (
              <UserCheck className="h-4.5 w-4.5" />
            ) : (
              <UserPlus className="h-4.5 w-4.5" />
            )}
          </span>
          <div>
            <h3 className="text-sm font-bold text-clinical-900">
              {activePatient
                ? isAr
                  ? `حفظ زيارة اليوم في ملف: ${activePatient.full_name}`
                  : `Save Today's Visit to Chart: ${activePatient.full_name}`
                : isAr
                  ? "تسجيل المريض الجديد وحفظ زيارة اليوم"
                  : "Save New Patient & Today's Visit Record"}
            </h3>
            <p className="inline-flex items-center gap-1 text-[11px] text-clinical-700">
              <Sparkles className="h-3 w-3" />
              {isAiAssisted
                ? isAr
                  ? "قام الذكاء الاصطناعي بملء المسودة الأولية والتاريخ — راجع وعدّل أي خانة ثم اضغط حفظ."
                  : "AI pre-filled the draft & date — review or edit any field, then click Save."
                : isAr
                  ? "وضع الحفظ المباشر بدون ذكاء اصطناعي — املأ بيانات الزيارة واضغط حفظ."
                  : "Direct Save mode (no AI) — enter the visit details and click Save."}
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-4 p-5">
        {errorMsg && (
          <div className="flex items-start gap-2 rounded-xl border border-alert-border bg-alert-bg p-3 text-xs font-medium text-alert-ink">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {!activePatient ? (
          <div className="space-y-3 rounded-2xl border border-border-hairline bg-canvas/60 p-4">
            <p className="text-xs font-bold text-ink">
              {isAr
                ? "بيانات المريض الجديد (تُملأ بواسطة الطبيب)"
                : "New Patient Details (Doctor Entry)"}
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-semibold text-ink">
                  {isAr ? "اسم المريض بالكامل *" : "Full Name *"}
                </label>
                <input
                  type="text"
                  required
                  value={patientForm.full_name}
                  onChange={(e) =>
                    setPatientForm({ ...patientForm, full_name: e.target.value })
                  }
                  placeholder={
                    isAr ? "مثال: الحاج محمود السيد" : "e.g., Mahmoud El-Sayed"
                  }
                  className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-xs text-ink outline-none focus:border-clinical-600"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-ink">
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
                  className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-xs text-ink outline-none focus:border-clinical-600"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-ink">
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
                  className="w-full rounded-xl border border-border-strong bg-surface px-2.5 py-2 text-xs text-ink outline-none focus:border-clinical-600"
                >
                  <option value="">—</option>
                  <option value="male">{isAr ? "ذكر" : "Male"}</option>
                  <option value="female">{isAr ? "أنثى" : "Female"}</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-ink">
                  {isAr ? "العنوان · Residence" : "Residence"}
                </label>
                <input
                  type="text"
                  value={patientForm.address}
                  onChange={(e) =>
                    setPatientForm({ ...patientForm, address: e.target.value })
                  }
                  className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-xs text-ink outline-none focus:border-clinical-600"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-ink">
                  {isAr ? "المهنة" : "المهنة / Occupation"}
                </label>
                <input
                  type="text"
                  value={patientForm.occupation}
                  onChange={(e) =>
                    setPatientForm({
                      ...patientForm,
                      occupation: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-xs text-ink outline-none focus:border-clinical-600"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-ink">
                  Marital Status
                </label>
                <select
                  value={patientForm.marital_status}
                  onChange={(e) =>
                    setPatientForm({
                      ...patientForm,
                      marital_status: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-border-strong bg-surface px-2.5 py-2 text-xs text-ink outline-none focus:border-clinical-600"
                >
                  <option value="">—</option>
                  <option value="Single">Single</option>
                  <option value="Married">Married</option>
                  <option value="Divorced">Divorced</option>
                  <option value="Widowed">Widowed</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-ink">
                  Special Habits
                </label>
                <input
                  type="text"
                  value={patientForm.special_habits}
                  onChange={(e) =>
                    setPatientForm({
                      ...patientForm,
                      special_habits: e.target.value,
                    })
                  }
                  placeholder="Smoker, Coffee..."
                  className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-xs text-ink outline-none focus:border-clinical-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-ink">
                  Past History
                </label>
                <input
                  type="text"
                  value={patientForm.past_hx}
                  onChange={(e) =>
                    setPatientForm({ ...patientForm, past_hx: e.target.value })
                  }
                  placeholder="DM, HTN, HCV, Surgeries..."
                  className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-xs text-ink outline-none focus:border-clinical-600"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-ink">
                  Allergies
                </label>
                <input
                  type="text"
                  value={patientForm.allergies}
                  onChange={(e) =>
                    setPatientForm({
                      ...patientForm,
                      allergies: e.target.value,
                    })
                  }
                  placeholder="Penicillin, NSAIDs..."
                  className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-xs text-ink outline-none focus:border-clinical-600"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-ink">
                  {isAr ? "رقم الهاتف" : "Phone"}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={patientForm.phone}
                  onChange={(e) =>
                    setPatientForm({ ...patientForm, phone: e.target.value })
                  }
                  className="w-full rounded-xl border border-border-strong bg-surface px-3 py-2 text-xs text-ink outline-none focus:border-clinical-600"
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-border-hairline bg-canvas/60 p-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-ink">
                Past Hx ({isAr ? "تحديث إن لزم" : "update if changed"})
              </label>
              <input
                type="text"
                value={patientForm.past_hx}
                onChange={(e) =>
                  setPatientForm({ ...patientForm, past_hx: e.target.value })
                }
                className="w-full rounded-xl border border-border-strong bg-surface px-3 py-1.5 text-xs text-ink outline-none focus:border-clinical-600"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-ink">
                Allergies ({isAr ? "تحديث إن لزم" : "update if changed"})
              </label>
              <input
                type="text"
                value={patientForm.allergies}
                onChange={(e) =>
                  setPatientForm({ ...patientForm, allergies: e.target.value })
                }
                className="w-full rounded-xl border border-border-strong bg-surface px-3 py-1.5 text-xs text-ink outline-none focus:border-clinical-600"
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-ink">
              {isAr ? "تاريخ الزيارة (تلقائي)" : "Visit Date (Auto)"}
            </label>
            <input
              type="date"
              dir="ltr"
              value={visitForm.visit_date}
              onChange={(e) =>
                setVisitForm({ ...visitForm, visit_date: e.target.value })
              }
              className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-xs text-ink outline-none focus:border-clinical-600 focus:bg-surface"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold text-clinical-900">
              Blood Pressure
            </label>
            <input
              type="text"
              dir="ltr"
              value={visitForm.blood_pressure}
              onChange={(e) =>
                setVisitForm({ ...visitForm, blood_pressure: e.target.value })
              }
              placeholder="120/80 mmHg"
              className="w-full rounded-xl border border-clinical-200 bg-clinical-50/40 px-3 py-2 font-mono text-xs text-ink outline-none focus:border-clinical-600 focus:bg-surface"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold text-clinical-900">
              Temperature
            </label>
            <input
              type="text"
              dir="ltr"
              value={visitForm.temperature}
              onChange={(e) =>
                setVisitForm({ ...visitForm, temperature: e.target.value })
              }
              placeholder="37.0 °C"
              className="w-full rounded-xl border border-clinical-200 bg-clinical-50/40 px-3 py-2 font-mono text-xs text-ink outline-none focus:border-clinical-600 focus:bg-surface"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold text-clinical-900">
              Weight
            </label>
            <input
              type="text"
              dir="ltr"
              value={visitForm.weight}
              onChange={(e) =>
                setVisitForm({ ...visitForm, weight: e.target.value })
              }
              placeholder="e.g., 78 kg"
              className="w-full rounded-xl border border-clinical-200 bg-clinical-50/40 px-3 py-2 font-mono text-xs text-ink outline-none focus:border-clinical-600 focus:bg-surface"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-ink">
              F/P · {isAr ? "المتابعة القادمة" : "Next Visit"}
            </label>
            <input
              type="text"
              value={visitForm.next_visit}
              onChange={(e) =>
                setVisitForm({ ...visitForm, next_visit: e.target.value })
              }
              placeholder={isAr ? "بعد أسبوعين..." : "After 2 weeks..."}
              className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-xs text-ink outline-none focus:border-clinical-600 focus:bg-surface"
            />
          </div>
        </div>

        {aiExtractingLabs && (
          <div className="flex items-center gap-2 rounded-xl border border-clinical-200 bg-clinical-50/70 px-3 py-2 text-[11px] font-semibold text-clinical-800">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            {isAr
              ? "جاري استخراج التحاليل والقياسات والأشعات المذكورة في التسجيل تلقائياً..."
              : "AI is auto-extracting spoken vitals, imaging & LAST LAB values from the recording..."}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-ink">
              MAIN · {isAr ? "الشكوى الرئيسية" : "Main Complaint"}
            </label>
            <input
              type="text"
              value={visitForm.chief_complaint}
              onChange={(e) =>
                setVisitForm({ ...visitForm, chief_complaint: e.target.value })
              }
              className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-xs text-ink outline-none focus:border-clinical-600 focus:bg-surface"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-ink">
              Conclusion · {isAr ? "الخلاصة" : "Clinical Conclusion"}
            </label>
            <input
              type="text"
              value={visitForm.conclusion}
              onChange={(e) =>
                setVisitForm({ ...visitForm, conclusion: e.target.value })
              }
              className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-xs text-ink outline-none focus:border-clinical-600 focus:bg-surface"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold text-clinical-900">
              Diagnosis *
            </label>
            <input
              type="text"
              required
              value={visitForm.diagnosis}
              onChange={(e) =>
                setVisitForm({ ...visitForm, diagnosis: e.target.value })
              }
              className="w-full rounded-xl border border-clinical-200 bg-clinical-50/40 px-3 py-2 text-xs font-semibold text-ink outline-none focus:border-clinical-600 focus:bg-surface"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-ink">
              Previous Inv · {isAr ? "فحوصات سابقة" : "Prior Inv"}
            </label>
            <input
              type="text"
              value={visitForm.previous_inv}
              onChange={(e) =>
                setVisitForm({ ...visitForm, previous_inv: e.target.value })
              }
              placeholder="Prior EGD, CT, Labs..."
              className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-xs text-ink outline-none focus:border-clinical-600 focus:bg-surface"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-ink">
              AUS
            </label>
            <input
              type="text"
              value={visitForm.aus}
              onChange={(e) =>
                setVisitForm({ ...visitForm, aus: e.target.value })
              }
              placeholder="Abdominal Ultrasound / Sonar"
              className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-xs text-ink outline-none focus:border-clinical-600 focus:bg-surface"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-ink">
              ECHO
            </label>
            <input
              type="text"
              value={visitForm.echo}
              onChange={(e) =>
                setVisitForm({ ...visitForm, echo: e.target.value })
              }
              placeholder="EF%, valves..."
              className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-xs text-ink outline-none focus:border-clinical-600 focus:bg-surface"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-ink">
              Other Imaging
            </label>
            <input
              type="text"
              value={visitForm.other_imaging}
              onChange={(e) =>
                setVisitForm({ ...visitForm, other_imaging: e.target.value })
              }
              placeholder="CT, MRI, MRCP, X-Ray..."
              className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-xs text-ink outline-none focus:border-clinical-600 focus:bg-surface"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-ink">
              LAB · {isAr ? "ملخص التحاليل" : "Lab Summary"}
            </label>
            <input
              type="text"
              value={visitForm.lab}
              onChange={(e) =>
                setVisitForm({
                  ...visitForm,
                  lab: e.target.value,
                  labs_and_imaging: e.target.value,
                })
              }
              className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-xs text-ink outline-none focus:border-clinical-600 focus:bg-surface"
            />
          </div>
        </div>

        {/* Structured 46-Field LAST LAB Panel (Pages 2 & 3) */}
        <LabPanelEditor
          lang={lang}
          value={visitForm.lab_panel}
          onChange={(nextPanel) =>
            setVisitForm({ ...visitForm, lab_panel: nextPanel })
          }
          aiFilledCount={aiFilledLabCount}
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-ink">
              Previous TTT · {isAr ? "العلاج السابق" : "Prior Treatment"}
            </label>
            <textarea
              rows={3}
              value={visitForm.previous_ttt}
              onChange={(e) =>
                setVisitForm({ ...visitForm, previous_ttt: e.target.value })
              }
              placeholder={isAr ? "الأدوية السابقة قبل الزيارة..." : "Medications taken prior to this visit..."}
              className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-xs text-ink outline-none focus:border-clinical-600 focus:bg-surface"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold text-clinical-900">
              TTT · {isAr ? "العلاج الموصوف (الروشتة)" : "Prescribed Treatment"}
            </label>
            <textarea
              rows={3}
              value={visitForm.prescribed_medications}
              onChange={(e) =>
                setVisitForm({
                  ...visitForm,
                  prescribed_medications: e.target.value,
                })
              }
              className="w-full rounded-xl border border-clinical-200 bg-clinical-50/40 px-3 py-2 text-xs text-ink outline-none focus:border-clinical-600 focus:bg-surface"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-ink">
              Req · {isAr ? "الفحوصات والتحاليل المطلوبة" : "Requested Investigations"}
            </label>
            <textarea
              rows={3}
              value={visitForm.requested_inv}
              onChange={(e) =>
                setVisitForm({ ...visitForm, requested_inv: e.target.value })
              }
              placeholder={isAr ? "التحاليل والأشعات المطلوبة للزيارة القادمة..." : "Labs, ultrasound, or endoscopy requested..."}
              className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-xs text-ink outline-none focus:border-clinical-600 focus:bg-surface"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-semibold text-ink">
            {isAr ? "ملاحظات الطبيب الإضافية" : "Additional Doctor Notes"}
          </label>
          <textarea
            rows={2}
            value={visitForm.doctor_notes}
            onChange={(e) =>
              setVisitForm({ ...visitForm, doctor_notes: e.target.value })
            }
            className="w-full rounded-xl border border-border-strong bg-canvas px-3 py-2 text-xs text-ink outline-none focus:border-clinical-600 focus:bg-surface"
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
          <button
            type="submit"
            disabled={saving || savedDone}
            className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-b from-clinical-700 to-clinical-900 px-6 py-2.5 text-sm font-bold text-white shadow-[0_10px_24px_-8px_rgba(10,51,48,0.5)] transition hover:brightness-110 disabled:opacity-60"
          >
            {savedDone ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                {isAr ? "تم الحفظ بنجاح!" : "Saved Successfully!"}
              </>
            ) : saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {isAr ? "جاري الحفظ..." : "Saving..."}
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                {isAr
                  ? "حفظ في سجل المريض والعودة للقائمة"
                  : "Save Record & Return to Patients"}
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
